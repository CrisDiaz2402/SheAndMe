export interface AccessCodeValidator {
  readonly requiredLength: number;
  isValid(candidate: string): Promise<boolean>;
}
