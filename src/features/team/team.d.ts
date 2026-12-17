export {};

declare global {
  /** Roles an owner can give to staff. The owner role is never handed out. */
  type StaffRole = Exclude<MemberRole, "owner">;

  interface TeamMember {
    /** The membership id, used to change a role or switch access. */
    id: string;
    name: string;
    email: string;
    role: MemberRole;
    status: "active" | "deactivated";
    joinedAt: string;
    isYou: boolean;
  }

  interface TeamInvitation {
    id: string;
    email: string;
    role: StaffRole;
    createdAt: string;
    expiresAt: string;
    expired: boolean;
  }

  interface TeamData {
    members: TeamMember[];
    /** Invitations not yet accepted or cancelled. */
    invitations: TeamInvitation[];
    /** Staff accounts the plan allows, counting the owner. Null means no limit. */
    maxStaff: number | null;
    /** Active members plus invitations still open. */
    seatsUsed: number;
  }

  /** What someone sees when they open an invitation link. */
  interface InvitePreview {
    businessName: string;
    role: StaffRole;
    email: string;
    state: "open" | "expired" | "used" | "cancelled";
  }

  interface InviteStaffParams {
    businessId: string;
    email: string;
    role: StaffRole;
  }

  /** The link to share with the person invited. It cannot be shown again later. */
  interface InviteLink {
    url: string;
    email: string;
  }

  interface ChangeMemberRoleParams {
    businessId: string;
    memberId: string;
    role: StaffRole;
  }

  interface SetMemberActiveParams {
    businessId: string;
    memberId: string;
    active: boolean;
  }

  interface RevokeInvitationParams {
    businessId: string;
    invitationId: string;
  }
}
