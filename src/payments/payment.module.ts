import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentController } from './payment.controller';
import { PaymentService } from './payment.service';
import { Cart } from '../cart/cart.entity';
import { CartItem } from '../cart/cart-item.entity';
import { OrderModule } from '../orders/order.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([Cart, CartItem]),
        OrderModule,
    ],
    controllers: [PaymentController],
    providers: [PaymentService],
})
export class PaymentModule { }
