import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { OrderService } from './order.service';
import { UpdateOrderStatusDto } from './dto/update-status.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/user.entity';

@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrderController {
  constructor(private readonly orderService: OrderService) { }

  @Post('checkout')
  @Roles(UserRole.CUSTOMER)
  checkout(@Request() req: any) {
    return this.orderService.checkout(req.user.id);
  }

  @Get('my-orders')
  @Roles(UserRole.CUSTOMER)
  getMyOrders(@Request() req: any) {
    return this.orderService.getMyOrders(req.user.id);
  }

  @Get('seller-orders')
  @Roles(UserRole.SELLER)
  getSellerOrders(@Request() req: any) {
    return this.orderService.getSellerOrders(req.user.id);
  }

  @Get('shipper-orders')
  @Roles(UserRole.SHIPPER)
  getShipperOrders(@Request() req: any) {
    return this.orderService.getShipperOrders(req.user.id);
  }

  @Get('shipper-orders/:id')
  @Roles(UserRole.SHIPPER)
  getShipperOrderById(@Param('id') id: string, @Request() req: any) {
    return this.orderService.getShipperOrderById(id, req.user.id);
  }

  @Get('admin/all')
  @Roles(UserRole.ADMIN)
  getAllOrders() {
    return this.orderService.getAllOrders();
  }

  @Get('shippers')
  @Roles(UserRole.SELLER, UserRole.ADMIN)
  getShippers() {
    return this.orderService.getShippers();
  }

  @Get(':id')
  @Roles(UserRole.CUSTOMER)
  getOrderById(@Param('id') id: string, @Request() req: any) {
    return this.orderService.getOrderById(id, req.user.id);
  }

  @Patch(':id/status')
  @Roles(UserRole.ADMIN)
  updateOrderStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.orderService.updateOrderStatus(id, dto.status);
  }

  @Patch(':id/seller-status')
  @Roles(UserRole.SELLER)
  updateSellerOrderStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
    @Request() req: any,
  ) {
    return this.orderService.updateSellerOrderStatus(
      id,
      dto.status,
      req.user.id,
    );
  }

  @Patch(':id/assign-shipper')
  @Roles(UserRole.SELLER, UserRole.ADMIN)
  assignShipper(
    @Param('id') id: string,
    @Body() body: { shipperId: string },
    @Request() req: any,
  ) {
    return this.orderService.assignShipper(id, body.shipperId, req.user.id);
  }

  @Patch(':id/shipping-status')
  @Roles(UserRole.SHIPPER)
  updateShippingStatus(
    @Param('id') id: string,
    @Body()
    body: { status: string; trackingNumber?: string; notes?: string },
    @Request() req: any,
  ) {
    return this.orderService.updateShippingStatus(
      id,
      body.status as any,
      req.user.id,
      body.trackingNumber,
      body.notes,
    );
  }
}
