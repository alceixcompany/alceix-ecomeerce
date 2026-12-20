import { Module } from "@nestjs/common";
import { GATEWAY, PAYMENT_CALLBACK } from "./application/gateway.port";
import { IntegrationsService } from "./application/integrations.service";
import { HttpGateway } from "./infrastructure/http-gateway";
import { IyzicoGateway } from "./infrastructure/iyzico-gateway";
@Module({
  providers: [
    IntegrationsService,
    HttpGateway,
    IyzicoGateway,
    // iyzico handles card payments/refunds directly; other operations use the bridge.
    { provide: GATEWAY, useExisting: IyzicoGateway },
    { provide: PAYMENT_CALLBACK, useExisting: IyzicoGateway },
  ],
  exports: [IntegrationsService],
})
export class IntegrationsModule {}
