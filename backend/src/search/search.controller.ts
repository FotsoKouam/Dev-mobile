import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { SearchService } from './search.service.js';
import { SearchQueryDto } from './dto/search-query.dto.js';
import { SearchAnswerResponseDto, SearchResultItemDto } from './dto/search-response.dto.js';

@ApiTags('search')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Recherche vectorielle et génération de réponse citée à partir des documents accessibles',
  })
  @ApiOkResponse({
    description: 'Réponse générée avec citations et sources documentaires',
    type: SearchAnswerResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Accès refusé aux rôles platform_admin et school_admin',
  })
  @ApiServiceUnavailableResponse({
    description: 'Service d embeddings ou de génération indisponible',
  })
  async search(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SearchQueryDto,
  ): Promise<SearchAnswerResponseDto> {
    return this.searchService.searchAndAnswer(
      {
        id: user.id,
        isPlatformAdmin: user.isPlatformAdmin,
      },
      dto,
    );
  }

  @Post('passages')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Recherche directe de passages dans les documents accessibles, sans génération de réponse',
  })
  @ApiOkResponse({
    description: 'Passages classés par proximité, avec document et page',
    type: [SearchResultItemDto],
  })
  @ApiForbiddenResponse({
    description: 'Accès refusé aux rôles platform_admin et school_admin',
  })
  @ApiServiceUnavailableResponse({
    description: 'Service d embeddings indisponible',
  })
  async searchPassages(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SearchQueryDto,
  ): Promise<SearchResultItemDto[]> {
    return this.searchService.searchPassages(
      {
        id: user.id,
        isPlatformAdmin: user.isPlatformAdmin,
      },
      dto,
    );
  }
}
