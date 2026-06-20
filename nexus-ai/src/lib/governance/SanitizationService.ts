import { KnowledgeSubmission } from './types';

export class SanitizationService {
  /**
   * Mock implementation of a sanitization filter.
   * In a real world scenario, this would use an LLM or an NLP engine like Microsoft Presidio
   * to detect and redact PII (Personal Identifiable Information) such as names, 
   * emails, phone numbers, CPFs, financials, etc.
   */
  public sanitizeContent(content: string): string {
    let sanitized = content;
    
    // Mock Regex rules for PII replacement
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    const cpfRegex = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g;
    const phoneRegex = /\(\d{2}\)\s\d{4,5}-\d{4}/g;
    const nameRegex = /\b(Sr\.|Sra\.|Dr\.|Dra\.)\s[A-Z][a-z]+(\s[A-Z][a-z]+)*\b/g;

    sanitized = sanitized.replace(emailRegex, '[EMAIL_REMOVIDO]');
    sanitized = sanitized.replace(cpfRegex, '[CPF_REMOVIDO]');
    sanitized = sanitized.replace(phoneRegex, '[TELEFONE_REMOVIDO]');
    sanitized = sanitized.replace(nameRegex, '[NOME_REMOVIDO]');

    // Emulação de um processo mais complexo
    return sanitized;
  }

  public processSubmission(submission: KnowledgeSubmission): KnowledgeSubmission {
    if (submission.status !== 'PENDING') {
      throw new Error("Only PENDING submissions can be sanitized.");
    }

    const sanitizedContent = this.sanitizeContent(submission.originalContent);

    return {
      ...submission,
      sanitizedContent,
      status: 'SANITIZED',
      updatedAt: new Date()
    };
  }
}
