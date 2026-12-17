import { unwrapAction } from "@/library/action-result";
import {
  acceptInvitationAction,
  changeMemberRoleAction,
  inviteStaffAction,
  revokeInvitationAction,
  setMemberActiveAction,
} from "./actions";

/** Browser-side wrappers around the team server actions. A failed action throws an `ActionError`. */

export async function inviteStaff(params: InviteStaffParams) {
  return unwrapAction(await inviteStaffAction(params));
}

export async function revokeInvitation(params: RevokeInvitationParams) {
  return unwrapAction(await revokeInvitationAction(params));
}

export async function changeMemberRole(params: ChangeMemberRoleParams) {
  return unwrapAction(await changeMemberRoleAction(params));
}

export async function setMemberActive(params: SetMemberActiveParams) {
  return unwrapAction(await setMemberActiveAction(params));
}

export async function acceptInvitation(token: string) {
  return unwrapAction(await acceptInvitationAction(token));
}
