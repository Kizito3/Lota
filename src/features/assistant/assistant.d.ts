export {};

declare global {
  /** One line of the chat as the browser keeps it. Only text is sent back to the server. */
  interface AssistantMessage {
    role: "user" | "assistant";
    text: string;
  }

  type ProposalTool = "add_product" | "add_customer" | "add_expense";

  /** A record the assistant has prepared. Nothing is saved until the user confirms it. */
  interface AssistantProposal {
    id: string;
    tool: ProposalTool;
    title: string;
    lines: { label: string; value: string }[];
    /** The request body for the matching create action, validated again when confirmed. */
    body: Record<string, unknown>;
  }

  interface SendAssistantMessageParams {
    businessId: string;
    history: AssistantMessage[];
    message: string;
  }

  interface AssistantReply {
    reply: string;
    proposals: AssistantProposal[];
    /** Messages left in this month's allowance. */
    remaining: number;
  }

  interface ConfirmProposalParams {
    businessId: string;
    tool: ProposalTool;
    body: Record<string, unknown>;
  }

  interface ConfirmedProposal {
    message: string;
  }

  /** What the assistant knows about the business it is helping. */
  interface AssistantContext {
    businessId: string;
    businessName: string;
    currency: string;
    expenseCategories: { id: string; name: string }[];
    productCategories: { id: string; name: string }[];
  }
}
