import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { TechnologyWriteDto } from './dto/technology-write.dto';
import { TechnologiesService } from './technologies.service';
import { technologyImagesMulterOptions } from './technology-image-upload.config';

@ApiTags('AdminTechnologies')
@ApiBearerAuth('bearer')
@ApiUnauthorizedResponse({ description: 'Unauthorized' })
@UseGuards(JwtAuthGuard)
@Controller('admin/technologies')
export class TechnologiesAdminController {
  constructor(private readonly technologiesService: TechnologiesService) {}

  @Get()
  @ApiOperation({ summary: 'List technologies (admin)' })
  @ApiOkResponse({ description: 'OK' })
  async list() {
    const docs = await this.technologiesService.findAllPublic();
    return docs.map((d) => this.technologiesService.toPublicJson(d));
  }

  @Post('upload-image')
  @ApiOperation({
    summary: 'Upload technology image (JPEG, PNG, GIF, WebP; max 5MB)',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiOkResponse({ description: 'Public URL path for stored file' })
  @UseInterceptors(FileInterceptor('file', technologyImagesMulterOptions))
  async uploadImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No image file provided');
    }
    return { url: `/uploads/technologies/${file.filename}` };
  }

  @Post()
  @ApiOperation({ summary: 'Create technology' })
  @ApiCreatedResponse({ description: 'Created' })
  @ApiConflictResponse({ description: 'Duplicate name' })
  async create(@Body() dto: TechnologyWriteDto) {
    const doc = await this.technologiesService.create(dto);
    return this.technologiesService.toPublicJson(doc);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update technology' })
  @ApiOkResponse({ description: 'Updated' })
  @ApiConflictResponse({ description: 'Duplicate name' })
  async update(@Param('id') id: string, @Body() dto: TechnologyWriteDto) {
    const doc = await this.technologiesService.update(id, dto);
    return this.technologiesService.toPublicJson(doc);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete technology (blocked if referenced)' })
  @ApiNoContentResponse({ description: 'Deleted' })
  @ApiConflictResponse({ description: 'In use by one or more projects' })
  async remove(@Param('id') id: string) {
    await this.technologiesService.remove(id);
  }
}
