"use client";
import { useRef } from "react";
import { useFormStatus } from "react-dom";
import { X, ChevronDown, SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
export function Modal({
  label,
  children,
  style = "btn",
}: {
  label: React.ReactNode;
  children: React.ReactNode;
  style?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button className={style} onClick={() => ref.current?.showModal()}>
        {label}
      </button>
      <dialog
        ref={ref}
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close();
        }}
      >
        <div>
          <button
            className="close"
            aria-label="Close"
            onClick={() => ref.current?.close()}
          >
            <X />
          </button>
          {children}
        </div>
      </dialog>
    </>
  );
}
export function Submit({
  children,
  style,
}: {
  children: React.ReactNode;
  style: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button className={style} disabled={pending}>
      {pending ? "Saving…" : children}
    </button>
  );
}
export function Sort({ options, value }: { options: string[]; value: string }) {
  const router = useRouter();
  return (
    <label className="sort">
      <SlidersHorizontal size={16} />
      {options.includes(value) ? value : options[0]}
      <ChevronDown size={15} />
      <select
        aria-label="Sort and filter"
        value={value || options[0]}
        onChange={(e) => {
          const u = new URL(location.href);
          u.searchParams.set("sort", e.target.value);
          u.searchParams.delete("page");
          router.push(u.pathname + u.search);
        }}
      >
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
