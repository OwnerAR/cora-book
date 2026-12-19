"use client";

import { Button } from "@/components/ui/ta-button";
import { Card } from "@/components/ui/card";
import SecurityItem from "@/components/main/profile/security/security-item";
import { PencilIcon } from "@/icons";
import { copy } from "@/lib/copy";
import { cn } from "@/utils";

const p = copy.profile;

export function QoraProfileSecurityCard({
  onChangePassword,
  className,
}: {
  onChangePassword: () => void;
  className?: string;
}) {
  return (
    <Card
      className={cn(
        "rounded-2xl border border-gray-200 bg-white p-5 lg:p-6 dark:border-gray-700 dark:bg-white/3",
        className,
      )}
    >
      <h4 className="text-lg font-semibold text-gray-800 dark:text-white/90">
        {p.securityTitle}
      </h4>
      <div className="mt-1">
        <SecurityItem
          title={p.changePasswordButton}
          description={p.securityPasswordDescription}
          action={
            <Button
              type="button"
              variant="outline"
              onClick={onChangePassword}
              className="gap-2"
            >
              <PencilIcon className="size-5" />
              <span>{p.changePasswordButton}</span>
            </Button>
          }
        />
      </div>
    </Card>
  );
}