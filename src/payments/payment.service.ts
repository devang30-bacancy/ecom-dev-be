import {
    Injectable,
    BadRequestException,
    InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import Stripe from 'stripe';
import { Cart } from '../cart/cart.entity';
import { OrderService } from '../orders/order.service';

@Injectable()
export class PaymentService {
    private stripe: Stripe;

    constructor(
        private configService: ConfigService,
        @InjectRepository(Cart)
        private cartRepository: Repository<Cart>,
        private orderService: OrderService,
    ) {
        this.stripe = new Stripe(
            this.configService.get<string>('STRIPE_SECRET_KEY'),
        );
    }

    async createPaymentIntent(userId: string) {
        const cart = await this.cartRepository.findOne({
            where: { userId },
            relations: ['items', 'items.product'],
        });

        if (!cart || !cart.items || cart.items.length === 0) {
            throw new BadRequestException('Your cart is empty');
        }

        let totalAmount = 0;
        for (const item of cart.items) {
            totalAmount += Number(item.priceSnapshot) * item.quantity;
        }

        // Stripe expects amount in cents
        const amountInCents = Math.round(totalAmount * 100);

        try {
            const paymentIntent = await this.stripe.paymentIntents.create({
                amount: amountInCents,
                currency: 'usd',
                metadata: {
                    userId,
                    cartId: cart.id,
                },
            });

            return {
                clientSecret: paymentIntent.client_secret,
                paymentIntentId: paymentIntent.id,
                amount: totalAmount,
            };
        } catch (error) {
            throw new InternalServerErrorException(
                'Failed to create payment intent',
            );
        }
    }

    async confirmPaymentAndCreateOrder(
        userId: string,
        paymentIntentId: string,
        shippingAddress: string,
        shippingCity: string,
        shippingState: string,
        shippingZip: string,
        shippingCountry?: string,
    ) {
        try {
            const paymentIntent =
                await this.stripe.paymentIntents.retrieve(paymentIntentId);

            if (paymentIntent.status !== 'succeeded') {
                throw new BadRequestException(
                    'Payment has not been completed. Current status: ' +
                    paymentIntent.status,
                );
            }
        } catch (error) {
            if (error instanceof BadRequestException) throw error;
            throw new BadRequestException('Invalid payment intent');
        }

        return this.orderService.checkout(
            userId,
            shippingAddress,
            shippingCity,
            shippingState,
            shippingZip,
            shippingCountry || 'US',
            paymentIntentId,
        );
    }
}
