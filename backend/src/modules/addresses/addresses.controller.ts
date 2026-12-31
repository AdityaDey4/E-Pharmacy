import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import { AppLoggerService } from '../../common/logger/app-logger.service';
import type { RequestWithUser } from '../../common/types/request-with-user';
import { getPageInfo, PaginationQueryDTO } from '../../utils/pagination';
import { createSuccessResponse } from '../../utils/response';
import { AddressesService } from './addresses.service';
import { CreateAddressApiDoc } from './api-docs/create-address-api-doc';
import { DeleteAddressApiDoc } from './api-docs/delete-address-api-doc';
import { ListAddressesApiDoc } from './api-docs/list-addresses-api-doc';
import { SetDefaultAddressApiDoc } from './api-docs/set-default-address-api-doc';
import { UpdateAddressApiDoc } from './api-docs/update-address-api-doc';
import { CreateAddressDTO, UpdateAddressDTO } from './dto/request.dto';
import type {
  AddressDeletedResponseDTO,
  AddressListResponseDTO,
  AddressResponseDTO,
} from './dto/response.dto';
import { mapAddressToDTO } from './mapper/addresses.mapper';

@ApiTags('Addresses')
@Roles('CUSTOMER')
@Controller('addresses')
export class AddressesController {
  constructor(
    private readonly addresses: AddressesService,
    private readonly logger: AppLoggerService,
  ) {}

  @ListAddressesApiDoc()
  @Get()
  async list(
    @Req() req: RequestWithUser,
    @Query() query: PaginationQueryDTO,
  ): Promise<AddressListResponseDTO> {
    const { page, limit } = query;
    const { items, totalCount } = await this.addresses.list(
      req.user.id,
      page,
      limit,
    );
    return createSuccessResponse('Addresses fetched', {
      items: items.map(mapAddressToDTO),
      pageInfo: getPageInfo(page, limit, totalCount),
    });
  }

  @CreateAddressApiDoc()
  @Post()
  async create(
    @Req() req: RequestWithUser,
    @Body() dto: CreateAddressDTO,
  ): Promise<AddressResponseDTO> {
    const address = await this.addresses.create(req.user.id, dto);
    this.log('create', address.id);
    return createSuccessResponse(
      'Address added successfully',
      mapAddressToDTO(address),
    );
  }

  @UpdateAddressApiDoc()
  @Patch(':id')
  async update(
    @Req() req: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAddressDTO,
  ): Promise<AddressResponseDTO> {
    const address = await this.addresses.update(req.user.id, id, dto);
    this.log('update', id);
    return createSuccessResponse(
      'Address updated successfully',
      mapAddressToDTO(address),
    );
  }

  @DeleteAddressApiDoc()
  @Delete(':id')
  async remove(
    @Req() req: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AddressDeletedResponseDTO> {
    await this.addresses.remove(req.user.id, id);
    this.log('remove', id);
    return createSuccessResponse('Address deleted successfully', null);
  }

  @SetDefaultAddressApiDoc()
  @Patch(':id/default')
  async setDefault(
    @Req() req: RequestWithUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AddressResponseDTO> {
    const address = await this.addresses.setDefault(req.user.id, id);
    this.log('setDefault', id);
    return createSuccessResponse(
      'Default address updated',
      mapAddressToDTO(address),
    );
  }

  /** Ids only: addresses are personal data and stay out of the logs. */
  private log(action: string, addressId: string) {
    this.logger.log(
      `Address ${addressId}: ${action}`,
      `AddressesController@${action}`,
    );
  }
}
