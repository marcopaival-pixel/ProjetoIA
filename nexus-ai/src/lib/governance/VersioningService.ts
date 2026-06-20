import { KnowledgePackageVersion, KnowledgeSubmission, TargetPackage } from './types';

export class VersioningService {
  private packageVersions: Map<TargetPackage, KnowledgePackageVersion[]> = new Map();

  constructor() {
    // Seed some initial versions
    const initialVersion: KnowledgePackageVersion = {
      id: 'v-init',
      targetPackage: 'ACADEMY_MASTER',
      version: '1.0.0',
      contentId: 'init-content',
      authorId: 'system',
      approvedBy: 'system',
      createdAt: new Date(),
      changeLog: 'Initial release'
    };
    this.packageVersions.set('ACADEMY_MASTER', [initialVersion]);
  }

  /**
   * Approves a submission, creating a new version of the target package.
   */
  public approveAndPublish(
    submission: KnowledgeSubmission, 
    adminId: string, 
    changeLog: string, 
    isMajor: boolean = false
  ): KnowledgePackageVersion {
    if (submission.status !== 'IN_ANALYSIS') {
      throw new Error("Submission must be IN_ANALYSIS to be approved.");
    }

    const currentVersions = this.packageVersions.get(submission.targetPackage) || [];
    const latestVersionString = currentVersions.length > 0 
      ? currentVersions[currentVersions.length - 1].version 
      : '1.0.0';

    const newVersionString = this.incrementVersion(latestVersionString, isMajor);

    const newVersion: KnowledgePackageVersion = {
      id: `v-${Date.now()}`,
      targetPackage: submission.targetPackage,
      version: newVersionString,
      contentId: submission.id, // Em um cenário real, salvaríamos o 'sanitizedContent' na base global e usaríamos o ID de lá
      authorId: submission.sourceDaughterId,
      approvedBy: adminId,
      createdAt: new Date(),
      changeLog: changeLog
    };

    if (!this.packageVersions.has(submission.targetPackage)) {
      this.packageVersions.set(submission.targetPackage, []);
    }
    this.packageVersions.get(submission.targetPackage)!.push(newVersion);

    return newVersion;
  }

  public getLatestVersion(pkg: TargetPackage): KnowledgePackageVersion | null {
    const versions = this.packageVersions.get(pkg);
    if (!versions || versions.length === 0) return null;
    return versions[versions.length - 1];
  }

  private incrementVersion(current: string, isMajor: boolean): string {
    const parts = current.split('.').map(Number);
    if (parts.length !== 3) return '1.0.0';

    if (isMajor) {
      return `${parts[0] + 1}.0.0`;
    } else {
      return `${parts[0]}.${parts[1] + 1}.0`;
    }
  }
}
