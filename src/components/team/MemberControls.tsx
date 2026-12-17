"use client";

import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import OptionSelect from "@/components/ui/OptionSelect";
import { Button } from "@/components/ui/button";
import { ROLE_LABELS } from "@/constants";
import { useChangeMemberRole, useSetMemberActive } from "@/features/team/mutations";

interface Props {
  businessId: string;
  member: TeamMember;
}

const ROLES: StaffRole[] = ["manager", "cashier", "inventory_manager"];

/** Change a team member's role, or switch their access off or on. Not shown for the owner. */
const MemberControls = ({ businessId, member }: Props) => {
  const router = useRouter();
  const changeRole = useChangeMemberRole();
  const setActive = useSetMemberActive();
  const active = member.status === "active";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="w-48">
        <OptionSelect
          id={`role-${member.id}`}
          value={member.role}
          onChange={(role) =>
            changeRole.mutate({ businessId, memberId: member.id, role: role as StaffRole }, { onSuccess: () => router.refresh() })
          }
          options={ROLES.map((value) => ({ value, label: ROLE_LABELS[value] }))}
          placeholder="Role"
        />
      </div>
      <Button
        type="button"
        variant="outline"
        className={`h-11 rounded-full px-4 ${active ? "text-destructive" : ""}`}
        disabled={setActive.isPending}
        onClick={() => setActive.mutate({ businessId, memberId: member.id, active: !active }, { onSuccess: () => router.refresh() })}
      >
        {setActive.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        {active ? "Switch off access" : "Restore access"}
      </Button>
    </div>
  );
};

export default MemberControls;
