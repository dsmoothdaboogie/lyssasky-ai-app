export interface ReferenceImage { bytes: Buffer; mimeType: string }
export interface GenerationInput {
  photoBytes: Buffer; mimeType: string; prompt: string;
  /** Optional style example photos, sent after the customer's photo (experiment; the app doesn't send any yet). */
  referenceImages?: ReferenceImage[];
}
export interface GenerationOutput { imageBytes: Buffer; mimeType: string; costEstimate: number; }
export interface GenerationProvider { generate(input: GenerationInput): Promise<GenerationOutput>; }
