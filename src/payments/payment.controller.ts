import {
    Controller,
    Post,
    Body,
    UseGuards,
    Request,
} from '@nestjs/common';
import { PaymentService } from './payment.service';
import { ConfirmPaymentDto } from './dto/confirm-payment.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/user.entity';

@Controller('payments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PaymentController {
    constructor(private readonly paymentService: PaymentService) { }

    @Post('create-intent')
    @Roles(UserRole.CUSTOMER)
    createPaymentIntent(@Request() req: any) {
        return this.paymentService.createPaymentIntent(req.user.id);
    }

    @Post('confirm')
    @Roles(UserRole.CUSTOMER)
    confirmPayment(@Request() req: any, @Body() dto: ConfirmPaymentDto) {
        return this.paymentService.confirmPaymentAndCreateOrder(
            req.user.id,
            dto.paymentIntentId,
            dto.shippingAddress,
            dto.shippingCity,
            dto.shippingState,
            dto.shippingZip,
            dto.shippingCountry,
        );
    }
}
