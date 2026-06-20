export interface AgentContext {
  organizationId: string;
  payload: any;
  history?: any[];
}

export interface AgentResult {
  status: "SUCCESS" | "FAILED" | "PENDING";
  actionTaken: string;
  metadata?: any;
}

export interface Agent {
  execute(context: AgentContext): Promise<AgentResult>;
}
