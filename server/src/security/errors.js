export class ScanError extends Error {
  constructor(code, message, status = 422) {
    super(message);
    this.name = 'ScanError';
    this.code = code;
    this.status = status;
  }
}
