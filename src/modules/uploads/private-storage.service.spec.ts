import { BadRequestException } from '@nestjs/common';
import { PrivateStorageService } from './private-storage.service';

describe('PrivateStorageService', () => {
  const service = new PrivateStorageService();

  it('rejects unsupported MIME types', async () => {
    await expect(
      service.savePrivateFile(Buffer.from('<html></html>'), 'bad.html', 'text/html'),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects mismatched file content magic bytes for PDF', async () => {
    await expect(
      service.savePrivateFile(
        Buffer.from('NOT_A_REAL_PDF_FILE'),
        'fake.pdf',
        'application/pdf',
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
