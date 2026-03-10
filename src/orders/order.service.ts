import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, ArrayContains } from 'typeorm';
import { Order, OrderStatus, PaymentStatus } from './order.entity';
import { OrderItem } from './order-item.entity';
import { Cart } from '../cart/cart.entity';
import { CartItem } from '../cart/cart-item.entity';
import { Product } from '../products/product.entity';
import { User, UserRole } from '../users/user.entity';

@Injectable()
export class OrderService {
  constructor(
    @InjectRepository(Order)
    private orderRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private orderItemRepository: Repository<OrderItem>,
    @InjectRepository(Cart)
    private cartRepository: Repository<Cart>,
    @InjectRepository(CartItem)
    private cartItemRepository: Repository<CartItem>,
    @InjectRepository(Product)
    private productRepository: Repository<Product>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private dataSource: DataSource,
  ) { }

  async checkout(
    userId: string,
    shippingAddress?: string,
    shippingCity?: string,
    shippingState?: string,
    shippingZip?: string,
    shippingCountry?: string,
    stripePaymentIntentId?: string,
  ): Promise<Order> {
    const cart = await this.cartRepository.findOne({
      where: { userId },
      relations: ['items', 'items.product'],
    });

    if (!cart || !cart.items || cart.items.length === 0) {
      throw new BadRequestException('Your cart is empty');
    }

    return this.dataSource.transaction(async (manager) => {
      let totalAmount = 0;
      const orderItemsData: Partial<OrderItem>[] = [];

      for (const cartItem of cart.items) {
        const product = await manager
          .getRepository(Product)
          .findOne({
            where: { id: cartItem.productId },
            lock: { mode: 'pessimistic_write' },
          });

        if (!product || !product.isActive) {
          throw new BadRequestException(
            `Product "${cartItem.product?.name || cartItem.productId}" is no longer available.`,
          );
        }

        if (product.stock < cartItem.quantity) {
          throw new BadRequestException(
            `Insufficient stock for "${product.name}". Available: ${product.stock}, Requested: ${cartItem.quantity}.`,
          );
        }

        product.stock -= cartItem.quantity;
        await manager.save(Product, product);

        const subtotal = Number(cartItem.priceSnapshot) * cartItem.quantity;
        totalAmount += subtotal;

        orderItemsData.push({
          productId: product.id,
          productNameSnapshot: product.name,
          priceSnapshot: cartItem.priceSnapshot,
          quantity: cartItem.quantity,
          subtotal,
        });
      }

      const order = manager.getRepository(Order).create({
        userId,
        totalAmount,
        status: OrderStatus.PLACED,
        paymentStatus: stripePaymentIntentId
          ? PaymentStatus.PAID
          : PaymentStatus.PENDING,
        stripePaymentIntentId: stripePaymentIntentId || null,
        shippingAddress: shippingAddress || null,
        shippingCity: shippingCity || null,
        shippingState: shippingState || null,
        shippingZip: shippingZip || null,
        shippingCountry: shippingCountry || null,
      });

      const savedOrder = await manager.save(Order, order);

      for (const itemData of orderItemsData) {
        const orderItem = manager.getRepository(OrderItem).create({
          ...itemData,
          orderId: savedOrder.id,
        });
        await manager.save(OrderItem, orderItem);
      }

      await manager.getRepository(CartItem).delete({ cartId: cart.id });

      return manager.getRepository(Order).findOne({
        where: { id: savedOrder.id },
        relations: ['items'],
      });
    });
  }

  async getMyOrders(userId: string): Promise<Order[]> {
    return this.orderRepository.find({
      where: { userId },
      relations: ['items', 'shipper'],
      order: { createdAt: 'DESC' },
    });
  }

  async getOrderById(id: string, userId: string): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id, userId },
      relations: ['items', 'shipper'],
    });

    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async getSellerOrders(sellerId: string): Promise<Order[]> {
    const orders = await this.orderRepository
      .createQueryBuilder('order')
      .innerJoinAndSelect('order.items', 'item')
      .leftJoinAndSelect('order.shipper', 'shipper')
      .leftJoinAndSelect('order.user', 'user')
      .innerJoin(
        Product,
        'product',
        'product.id = item."productId"::uuid AND product."sellerId" = :sellerId',
        { sellerId },
      )
      .orderBy('order.createdAt', 'DESC')
      .getMany();

    return orders;
  }

  async updateOrderStatus(
    id: string,
    status: OrderStatus,
  ): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id },
      relations: ['items'],
    });

    if (!order) throw new NotFoundException('Order not found');

    order.status = status;
    if (status === OrderStatus.DELIVERED) {
      order.deliveredAt = new Date();
    }
    return this.orderRepository.save(order);
  }

  async getAllOrders(): Promise<Order[]> {
    return this.orderRepository.find({
      relations: ['items', 'user', 'shipper'],
      order: { createdAt: 'DESC' },
    });
  }

  async updateSellerOrderStatus(
    orderId: string,
    status: OrderStatus,
    sellerId: string,
  ): Promise<Order> {
    const order = await this.orderRepository
      .createQueryBuilder('order')
      .innerJoinAndSelect('order.items', 'item')
      .leftJoinAndSelect('order.shipper', 'shipper')
      .innerJoin(
        Product,
        'product',
        'product.id = item."productId"::uuid AND product."sellerId" = :sellerId',
        { sellerId },
      )
      .where('order.id = :orderId', { orderId })
      .getOne();

    if (!order) {
      throw new NotFoundException(
        'Order not found or does not contain your products',
      );
    }

    const allowedTransitions: Partial<Record<OrderStatus, OrderStatus[]>> = {
      [OrderStatus.PLACED]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
      [OrderStatus.CONFIRMED]: [OrderStatus.CANCELLED],
    };

    const allowed = allowedTransitions[order.status] || [];
    if (!allowed.includes(status)) {
      throw new BadRequestException(
        `Cannot transition from ${order.status} to ${status}`,
      );
    }

    // Restore stock when cancelling
    if (status === OrderStatus.CANCELLED) {
      await this.dataSource.transaction(async (manager) => {
        for (const item of order.items) {
          const product = await manager
            .getRepository(Product)
            .findOne({ where: { id: item.productId } });
          if (product) {
            product.stock += item.quantity;
            await manager.save(Product, product);
          }
        }
        order.status = status;
        await manager.save(Order, order);
      });
      return this.orderRepository.findOne({
        where: { id: orderId },
        relations: ['items', 'shipper'],
      });
    }

    order.status = status;
    return this.orderRepository.save(order);
  }

  async assignShipper(
    orderId: string,
    shipperId: string,
    sellerId: string,
  ): Promise<Order> {
    // Verify the order has products from this seller
    const order = await this.orderRepository
      .createQueryBuilder('order')
      .innerJoinAndSelect('order.items', 'item')
      .innerJoin(
        Product,
        'product',
        'product.id = item."productId"::uuid AND product."sellerId" = :sellerId',
        { sellerId },
      )
      .where('order.id = :orderId', { orderId })
      .getOne();

    if (!order) {
      throw new NotFoundException(
        'Order not found or does not contain your products',
      );
    }

    // Verify the shipper exists and has SHIPPER role
    const shipper = await this.userRepository.findOne({
      where: { id: shipperId },
    });

    if (!shipper || !shipper.roles.includes(UserRole.SHIPPER)) {
      throw new BadRequestException('Invalid shipper');
    }

    order.shipperId = shipperId;
    order.status = OrderStatus.CONFIRMED;
    return this.orderRepository.save(order);
  }

  async getShipperOrders(shipperId: string): Promise<Order[]> {
    return this.orderRepository.find({
      where: { shipperId },
      relations: ['items', 'user'],
      order: { createdAt: 'DESC' },
    });
  }

  async getShipperOrderById(orderId: string, shipperId: string): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id: orderId, shipperId },
      relations: ['items', 'user'],
    });
    if (!order) throw new NotFoundException('Order not found or not assigned to you');
    return order;
  }

  async updateShippingStatus(
    orderId: string,
    status: OrderStatus,
    shipperId: string,
    trackingNumber?: string,
    notes?: string,
  ): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id: orderId, shipperId },
      relations: ['items'],
    });

    if (!order) {
      throw new NotFoundException(
        'Order not found or not assigned to you',
      );
    }

    const allowedStatuses = [
      OrderStatus.SHIPPED,
      OrderStatus.OUT_FOR_DELIVERY,
      OrderStatus.DELIVERED,
    ];

    if (!allowedStatuses.includes(status)) {
      throw new BadRequestException(
        `Shipper can only set status to: ${allowedStatuses.join(', ')}`,
      );
    }

    order.status = status;

    if (trackingNumber) {
      order.trackingNumber = trackingNumber;
    }
    if (notes) {
      order.shipperNotes = notes;
    }
    if (status === OrderStatus.SHIPPED && !order.shippedAt) {
      order.shippedAt = new Date();
    }
    if (status === OrderStatus.DELIVERED) {
      order.deliveredAt = new Date();
    }

    return this.orderRepository.save(order);
  }

  async getShippers(): Promise<User[]> {
    return this.userRepository.find({
      where: { roles: ArrayContains([UserRole.SHIPPER]) },
    });
  }
}
