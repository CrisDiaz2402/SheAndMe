export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class InvalidConfigurationError extends DomainError {}

export class ContentLoadError extends DomainError {}
