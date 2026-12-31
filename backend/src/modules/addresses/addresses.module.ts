import { Module } from '@nestjs/common';
import { AddressesController } from './addresses.controller';
import { AddressesService } from './addresses.service';

@Module({
  controllers: [AddressesController],
  providers: [AddressesService],
  // Checkout will need to read an address in Phase 4.
  exports: [AddressesService],
})
export class AddressesModule {}
