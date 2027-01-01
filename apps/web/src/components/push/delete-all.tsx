import { AlertDialog } from "radix-ui";

import { textButton } from "@/components/push/notice-item";
import { buttonClasses } from "@/components/ui/button";
import { push } from "@/content/push";

/** "Delete all", which asks first in a sheet at the foot of the screen. */
export function DeleteAll({ onConfirm }: { onConfirm: () => void }) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger className={`${textButton} text-accent-ink`}>
        {push.deleteAll}
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-40 bg-deep/50" />
        <AlertDialog.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto grid max-w-[680px] gap-3 rounded-t-md bg-surface px-4 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] font-ui text-ink shadow-menu">
          <AlertDialog.Title className="font-semibold">{push.askDeleteAll}</AlertDialog.Title>
          <AlertDialog.Description className="text-[15px]">
            {push.deleteWarning}
          </AlertDialog.Description>
          <AlertDialog.Action className={buttonClasses("primary")} onClick={onConfirm}>
            {push.deleteAll}
          </AlertDialog.Action>
          <AlertDialog.Cancel className={buttonClasses("outline")}>{push.keep}</AlertDialog.Cancel>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
