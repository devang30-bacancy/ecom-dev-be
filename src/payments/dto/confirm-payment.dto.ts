import { IsString, IsOptional } from 'class-validator';

export class ConfirmPaymentDto {
    @IsString()
    paymentIntentId: string;

    @IsString()
    shippingAddress: string;

    @IsString()
    shippingCity: string;

    @IsString()
    shippingState: string;

    @IsString()
    shippingZip: string;

    @IsString()
    @IsOptional()
    shippingCountry?: string;
}
