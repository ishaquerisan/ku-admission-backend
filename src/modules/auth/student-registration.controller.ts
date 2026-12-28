import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { StudentRegistrationService } from './student-registration.service';
import {
  ResendVerificationDto,
  StudentRegisterDto,
  VerifyContactDto,
} from './dto/student-registration.dto';
import { Public, ResponseMessage } from '../../common/decorators/metadata.decorators';
import { RequestWithContext } from '../../common/decorators/current-user.decorator';
import { extractRequestMeta } from '../../common/utils/security.util';

@ApiTags('Student Registration')
@Controller('auth')
export class StudentRegistrationController {
  constructor(private readonly service: StudentRegistrationService) {}

  @Public()
  @Get('registration-window/:windowPublicId')
  @ResponseMessage('Registration window status fetched')
  getRegistrationWindow(@Param('windowPublicId') windowPublicId: string) {
    return this.service.getRegistrationWindowStatus(windowPublicId);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('student-register')
  @ResponseMessage('Student account registered')
  register(@Body() dto: StudentRegisterDto, @Req() req: RequestWithContext) {
    return this.service.register(dto, extractRequestMeta(req));
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('verify-contact')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Contact verification processed')
  verifyContact(@Body() dto: VerifyContactDto, @Req() req: RequestWithContext) {
    return this.service.verifyContact(dto, extractRequestMeta(req));
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('resend-verification')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Verification code resent')
  resend(@Body() dto: ResendVerificationDto, @Req() req: RequestWithContext) {
    return this.service.resendVerification(dto, extractRequestMeta(req));
  }
}
