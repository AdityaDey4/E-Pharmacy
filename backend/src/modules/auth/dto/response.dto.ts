import type { AppResponseWrapperDTO } from '../../../utils/response';
import type { UserDTO } from '../../users/dto/response.dto';

export type AuthUserResponseDTO = AppResponseWrapperDTO<UserDTO>;
export type LogoutResponseDTO = AppResponseWrapperDTO<null>;
