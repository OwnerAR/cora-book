"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/ta-button";
import { Card } from "@/components/ui/card";
import { Field, inputClassName } from "@/components/ui/qora-field";
import InfoField from "@/components/main/profile/personal-information/info-field";
import { PencilIcon } from "@/icons";
import { copy } from "@/lib/copy";
import type { User } from "@/lib/types";
import { cn } from "@/utils";

const p = copy.profile;

export function QoraProfilePersonalCard({
  user,
  newEmail,
  onNewEmailChange,
  emailDirty,
  saving,
  onRequestSaveEmail,
  className,
}: {
  user: User;
  newEmail: string;
  onNewEmailChange: (v: string) => void;
  emailDirty: boolean;
  saving: boolean;
  onRequestSaveEmail: (e: React.FormEvent) => void;
  className?: string;
}) {
  const initial =
    user.nama?.trim().charAt(0).toUpperCase() ||
    user.email?.trim().charAt(0).toUpperCase() ||
    "?";
  const roleLabel =
    user.role === "admin" ? p.roleAdmin : p.roleKasir;

  return (
    <Card
      className={cn(
        "relative overflow-hidden rounded-2xl border border-gray-200 p-5 sm:p-6 lg:p-7 dark:border-gray-700 dark:bg-white/3",
        className,
      )}
    >
      <h2 className="text-base font-semibold text-gray-800 sm:text-lg dark:text-white/90">
        {p.personalInfoTitle}
      </h2>

      <div className="mt-4 flex items-center gap-4 sm:gap-6">
        <Avatar className="size-16 shrink-0 sm:size-20">
          <AvatarFallback className="bg-brand-400 text-xl font-medium text-white sm:text-2xl">
            {initial}
          </AvatarFallback>
        </Avatar>
        <div className="flex flex-col gap-1">
          <h3 className="text-base font-semibold text-gray-800 sm:text-lg dark:text-white/90">
            {user.nama}
          </h3>
          <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 sm:text-sm dark:text-gray-400">
            <span>{roleLabel}</span>
            {user.cabangName && (
              <>
                <span className="inline-block h-3.5 w-px bg-gray-300 dark:bg-gray-700" />
                <span>{user.cabangName}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <InfoField label={p.labelNama} value={user.nama} />
        <InfoField label={p.nomorHpLabel} value={user.nomorHp || "—"} />
        {user.organizationSlug && (
          <InfoField label={p.kodeUsahaLabel} value={user.organizationSlug} />
        )}
        <InfoField label={p.labelPeran} value={roleLabel} />
      </div>

      <form
        onSubmit={onRequestSaveEmail}
        className="mt-6 border-t border-gray-100 pt-6 dark:border-gray-800"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-md flex-1">
            <Field label={p.emailLabel} htmlFor="prof-email">
              <input
                id="prof-email"
                type="email"
                required
                className={inputClassName()}
                value={newEmail}
                onChange={(e) => onNewEmailChange(e.target.value)}
                placeholder={p.emailPlaceholder}
              />
            </Field>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {p.currentPasswordHint}
            </p>
          </div>
          <Button
            type="submit"
            variant="outline"
            size="sm"
            className="h-9 gap-2 px-3.5"
            disabled={!emailDirty || saving}
          >
            <PencilIcon className="size-4.5" />
            <span>{p.saveEmail}</span>
          </Button>
        </div>
      </form>
    </Card>
  );
}