"use client";

import {
  CheckCircleIcon,
  EnvelopeSimpleIcon,
  GoogleLogoIcon,
  SignOutIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { PasswordInput } from "@/components/auth/password-input";
import { formatBytes } from "@/components/library/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { useStorage } from "@/hooks/use-account";
import { authClient, authErrorMessage, signOut, useSession } from "@/lib/auth-client";
import { SettingsRow, SettingsSection } from "./section";

/** Which ways this account can sign in (password, Google). */
function useSignInMethods() {
  return useQuery({
    queryKey: ["auth", "accounts"],
    queryFn: async () => {
      const { data, error } = await authClient.listAccounts();
      if (error) throw new Error(error.message || "Couldn't load sign-in methods.");
      return data.map((a) => a.providerId);
    },
  });
}

function ChangePassword() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!open)
    return (
      <Button variant="outline" onClick={() => setOpen(true)}>
        Change password
      </Button>
    );
  return (
    <form
      className="grid w-full gap-2 sm:w-80"
      onSubmit={async (e) => {
        e.preventDefault();
        if (next.length < 10) {
          setError("Use at least 10 characters.");
          return;
        }
        setBusy(true);
        setError(null);
        const res = await authClient.changePassword({
          currentPassword: current,
          newPassword: next,
          revokeOtherSessions: true,
        });
        setBusy(false);
        if (res.error) {
          setError(
            res.error.code === "INVALID_PASSWORD"
              ? "Your current password isn't right."
              : authErrorMessage(res.error.code, res.error.message),
          );
          return;
        }
        toast.success("Password changed. Other devices were signed out.");
        setOpen(false);
        setCurrent("");
        setNext("");
      }}
    >
      <PasswordInput
        aria-label="Current password"
        placeholder="Current password"
        autoComplete="current-password"
        value={current}
        onChange={(e) => setCurrent(e.target.value)}
        required
      />
      <PasswordInput
        aria-label="New password"
        placeholder="New password (10+ characters)"
        autoComplete="new-password"
        value={next}
        onChange={(e) => setNext(e.target.value)}
        required
      />
      {error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>
          {busy ? <Spinner /> : null} Save password
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function DeleteAccount({ email, hasPassword }: { email: string; hasPassword: boolean }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const storage = useStorage();
  const router = useRouter();
  const qc = useQueryClient();
  const confirmed = typed.trim().toLowerCase() === email.toLowerCase();

  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}>
        Delete
      </Button>
      <Modal
        open={open}
        size="sm"
        dismissible={!busy}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) {
            setTyped("");
            setPassword("");
            setError(null);
          }
        }}
      >
        <form
          className="contents"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!confirmed || (hasPassword && !password)) return;
            setBusy(true);
            setError(null);
            const res = await authClient.deleteUser(hasPassword ? { password } : {});
            if (res.error) {
              setBusy(false);
              setError(
                res.error.code === "INVALID_PASSWORD"
                  ? "That password isn't right."
                  : res.error.code === "SESSION_EXPIRED"
                    ? "For your safety, sign out and sign in again, then delete your account within a day."
                    : res.error.message ||
                      "We couldn't delete your account. Nothing was removed; please try again.",
              );
              return;
            }
            qc.clear();
            toast.success("Your account and everything in it has been deleted.");
            router.replace("/");
          }}
        >
          <ModalHeader
            title="Delete your account?"
            description={
              <>
                This permanently erases your account and everything in it:
                {storage.data
                  ? ` ${storage.data.documentCount} ${storage.data.documentCount === 1 ? "document" : "documents"} (${formatBytes(storage.data.usedBytes)}),`
                  : " your documents,"}{" "}
                every version, chat, space, note and setting. It can't be undone.
              </>
            }
          />
          <ModalBody className="grid gap-4 py-3">
            <div className="grid gap-1.5">
              <label htmlFor="confirm-email">
                Type <strong className="font-semibold break-all">{email}</strong> to confirm
              </label>
              <Input
                id="confirm-email"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                autoComplete="off"
                spellCheck={false}
                disabled={busy}
              />
            </div>
            {hasPassword ? (
              <div className="grid gap-1.5">
                <label htmlFor="confirm-password">Your password</label>
                <PasswordInput
                  id="confirm-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  disabled={busy}
                />
              </div>
            ) : null}
            {error ? (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            ) : null}
          </ModalBody>
          <ModalFooter className="pt-4">
            <Button type="button" variant="outline" disabled={busy} onClick={() => setOpen(false)}>
              Keep my account
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={busy || !confirmed || (hasPassword && !password)}
            >
              {busy ? (
                <>
                  <Spinner /> Deleting everything…
                </>
              ) : (
                "Delete forever"
              )}
            </Button>
          </ModalFooter>
        </form>
      </Modal>
    </>
  );
}

export function AccountTab() {
  const { data: session } = useSession();
  const methods = useSignInMethods();
  const router = useRouter();
  const qc = useQueryClient();
  const [revoking, setRevoking] = useState(false);
  const user = session?.user;
  const hasPassword = methods.data?.includes("credential") ?? false;
  const hasGoogle = methods.data?.includes("google") ?? false;

  return (
    <div className="space-y-8">
      <SettingsSection>
        <SettingsRow label="Email">
          {user ? (
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate">{user.email}</span>
              {user.emailVerified ? (
                <Badge variant="secondary" className="gap-1">
                  <CheckCircleIcon weight="fill" className="text-success" /> Verified
                </Badge>
              ) : null}
            </span>
          ) : (
            <Skeleton className="h-5 w-48" />
          )}
        </SettingsRow>
        <SettingsRow label="Sign-in methods">
          {methods.isPending ? (
            <Skeleton className="h-6 w-40" />
          ) : methods.error ? (
            <span className="text-muted-foreground">Couldn't load.</span>
          ) : (
            <span className="flex flex-wrap gap-2">
              {hasPassword ? (
                <Badge variant="outline" className="gap-1.5">
                  <EnvelopeSimpleIcon /> Email and password
                </Badge>
              ) : null}
              {hasGoogle ? (
                <Badge variant="outline" className="gap-1.5">
                  <GoogleLogoIcon /> Google
                </Badge>
              ) : null}
            </span>
          )}
        </SettingsRow>
        {hasPassword ? (
          <SettingsRow label="Password" description="Changing it signs out your other devices.">
            <ChangePassword />
          </SettingsRow>
        ) : null}
      </SettingsSection>

      <SettingsSection title="Sessions">
        <SettingsRow
          label="Sign out of other devices"
          description="Ends every session except this one, e.g. after using a shared computer."
        >
          <Button
            variant="outline"
            disabled={revoking}
            onClick={async () => {
              setRevoking(true);
              const { error } = await authClient.revokeOtherSessions();
              setRevoking(false);
              if (error) toast.error(error.message || "Couldn't sign out other devices.");
              else toast.success("Signed out everywhere else.");
            }}
          >
            {revoking ? <Spinner /> : null} Sign out others
          </Button>
        </SettingsRow>
        <SettingsRow label="Sign out of this device">
          <Button
            variant="outline"
            onClick={async () => {
              await signOut();
              qc.clear();
              router.replace("/sign-in");
            }}
          >
            <SignOutIcon /> Sign out
          </Button>
        </SettingsRow>
      </SettingsSection>

      <SettingsSection
        danger
        title={
          <>
            <WarningIcon weight="fill" /> Danger zone
          </>
        }
      >
        <SettingsRow
          label="Delete my account"
          description="Removes your files from storage first, then every chat, note, space and setting, then the account itself."
        >
          {user && !methods.isPending ? (
            <DeleteAccount email={user.email} hasPassword={hasPassword} />
          ) : (
            <Skeleton className="h-8 w-32 rounded-full" />
          )}
        </SettingsRow>
      </SettingsSection>
    </div>
  );
}
