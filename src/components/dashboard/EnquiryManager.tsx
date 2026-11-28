"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Mail, MessageCircle, Phone, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, type EnquiryRecord } from "@/lib/api";
import { whatsappNumber, type EmailStatus } from "@/lib/enquiries";
import { AdminTable, Breadcrumb, MetaBox, PageTitle, Panel, btnSecondary, formatDate } from "@/components/dashboard/admin-ui";
import { useConfirm } from "@/components/dashboard/confirm";

type SectionProps = {
  /** undefined = table, otherwise an enquiry id */
  routeId?: string;
  navigate: (hash: string) => void;
  onDirtyChange: (dirty: boolean) => void;
};

type Filter = "all" | "unread" | "failed";

const emailBadge: Record<EmailStatus, { label: string; cls: string }> = {
  sent: { label: "Emailed", cls: "bg-emerald-50 text-emerald-700" },
  failed: { label: "Email failed", cls: "bg-red-50 text-red-700" },
  not_configured: { label: "Not emailed", cls: "bg-amber-50 text-amber-700" },
  pending: { label: "Pending", cls: "bg-slate-100 text-slate-600" },
};

const EmailBadge = ({ status }: { status: EmailStatus }) => {
  const b = emailBadge[status] ?? emailBadge.pending;
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${b.cls}`}>{b.label}</span>;
};

/** Received time with hour:minute — enquiries need more than the date. */
function formatReceived(value: string) {
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? formatDate(value)
    : d.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}

const EnquiryManager = ({ routeId, navigate }: SectionProps) => {
  const confirm = useConfirm();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<EnquiryRecord[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [resending, setResending] = useState(false);

  async function refresh() {
    setLoading(true);
    try {
      setItems(await api.enquiries.list());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load enquiries");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);

  const replace = (row: EnquiryRecord) => setItems((list) => list.map((x) => (x.id === row.id ? row : x)));
  const selected = useMemo(() => (routeId ? items.find((x) => x.id === routeId) ?? null : null), [items, routeId]);

  // Opening an enquiry marks it read — once per visit, so "Mark unread" sticks.
  const autoRead = useRef<string | null>(null);
  useEffect(() => {
    if (!selected || autoRead.current === selected.id) return;
    autoRead.current = selected.id;
    if (!selected.is_read) api.enquiries.setRead(selected.id, true).then(replace).catch(() => {});
  }, [selected]);

  const counts = useMemo(
    () => ({ all: items.length, unread: items.filter((x) => !x.is_read).length, failed: items.filter((x) => x.email_status === "failed").length }),
    [items],
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((x) => {
      if (filter === "unread" && x.is_read) return false;
      if (filter === "failed" && x.email_status !== "failed") return false;
      if (!q) return true;
      return [x.name, x.email, x.phone, x.subject, x.machine_type ?? "", x.message ?? ""].some((v) => v.toLowerCase().includes(q));
    });
  }, [items, search, filter]);

  async function setRead(row: EnquiryRecord, isRead: boolean) {
    try {
      replace(await api.enquiries.setRead(row.id, isRead));
      toast.success(isRead ? "Marked as read" : "Marked as unread");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update enquiry");
    }
  }

  async function resend(row: EnquiryRecord) {
    setResending(true);
    try {
      const updated = await api.enquiries.resend(row.id);
      replace(updated);
      if (updated.email_status === "sent") toast.success("Email sent");
      else if (updated.email_status === "not_configured") toast.error("Email is not set up on the server yet (Mailjet keys missing)");
      else toast.error(`Email failed: ${updated.email_error ?? "unknown error"}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not resend email");
    } finally {
      setResending(false);
    }
  }

  async function remove(row: EnquiryRecord) {
    const ok = await confirm({ title: "Delete this enquiry?", description: `From ${row.name} — "${row.subject}". This cannot be undone.`, confirmLabel: "Delete" });
    if (!ok) return false;
    try {
      await api.enquiries.remove(row.id);
      setItems((list) => list.filter((x) => x.id !== row.id));
      toast.success("Enquiry deleted");
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not delete enquiry");
      return false;
    }
  }

  async function bulk(actionId: string, ids: string[]) {
    const chosen = items.filter((x) => ids.includes(x.id));
    if (actionId === "delete") {
      const ok = await confirm({ title: `Delete ${chosen.length} enquiries?`, description: "This cannot be undone.", confirmLabel: "Delete" });
      if (!ok) return;
      let failed = 0;
      for (const row of chosen) await api.enquiries.remove(row.id).catch(() => failed++);
      if (failed) toast.error(`${failed} of ${chosen.length} enquiries could not be deleted`);
      else toast.success("Enquiries deleted");
      await refresh();
      return;
    }
    const isRead = actionId === "read";
    let failed = 0;
    for (const row of chosen) await api.enquiries.setRead(row.id, isRead).then(replace).catch(() => failed++);
    if (failed) toast.error(`${failed} of ${chosen.length} enquiries could not be updated`);
    else toast.success(isRead ? "Marked as read" : "Marked as unread");
  }

  const filterLink = (key: Filter, label: string, count: number) => (
    <button
      type="button"
      onClick={() => setFilter(key)}
      className={filter === key ? "font-semibold text-slate-900" : "text-accent hover:underline"}
      aria-pressed={filter === key}
    >
      {label} <span className="text-slate-400">({count})</span>
    </button>
  );

  /* -------------------------------------------------------------- table */
  if (!routeId) {
    return (
      <>
        <PageTitle title="Enquiries">
          <p className="text-sm text-slate-500">Messages sent from the website contact form. Each one is also emailed to the owner.</p>
        </PageTitle>
        <AdminTable
          rows={rows}
          loading={loading}
          columns={[{ label: "From" }, { label: "Subject" }, { label: "Machine type", className: "w-48" }, { label: "Email", className: "w-32" }, { label: "Received", className: "w-44" }]}
          emptyText={items.length === 0 ? "No enquiries yet." : "No enquiries match."}
          search={search}
          onSearch={setSearch}
          searchPlaceholder="Search enquiries"
          filterSlot={
            <div className="mr-2 flex items-center gap-2">
              {filterLink("all", "All", counts.all)}
              <span className="text-slate-300">|</span>
              {filterLink("unread", "Unread", counts.unread)}
              <span className="text-slate-300">|</span>
              {filterLink("failed", "Email failed", counts.failed)}
            </div>
          }
          bulkActions={[
            { id: "read", label: "Mark as read" },
            { id: "unread", label: "Mark as unread" },
            { id: "delete", label: "Delete", danger: true },
          ]}
          onBulk={bulk}
          renderRow={(x) => (
            <>
              <td className="py-2.5 pr-4 first:pl-6">
                <button type="button" onClick={() => navigate(`/enquiries/${x.id}`)} className="text-left">
                  <span className={`flex items-center gap-2 ${x.is_read ? "text-slate-700" : "font-bold text-slate-900"}`}>
                    {!x.is_read ? <span className="h-2 w-2 shrink-0 rounded-full bg-accent" aria-label="Unread" /> : null}
                    {x.name}
                  </span>
                  <span className="block text-xs text-slate-500">{x.phone}</span>
                </button>
              </td>
              <td className={`py-2.5 pr-4 ${x.is_read ? "text-slate-700" : "font-semibold text-slate-900"}`}>
                <button type="button" onClick={() => navigate(`/enquiries/${x.id}`)} className="line-clamp-2 text-left hover:text-accent">
                  {x.subject}
                </button>
              </td>
              <td className="py-2.5 pr-4 text-slate-500">{x.machine_type ?? "—"}</td>
              <td className="py-2.5 pr-4">
                <EmailBadge status={x.email_status} />
              </td>
              <td className="py-2.5 pr-4 text-slate-500">{formatReceived(x.created_at)}</td>
            </>
          )}
        />
      </>
    );
  }

  /* ------------------------------------------------------------- detail */
  if (loading) {
    return (
      <div className="flex items-center gap-2 p-6 text-slate-500">
        <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Loading…
      </div>
    );
  }
  if (!selected) {
    return (
      <div className="p-6 text-slate-600">
        This enquiry no longer exists.{" "}
        <button type="button" onClick={() => navigate("/enquiries")} className="font-semibold text-accent hover:underline">
          Back to enquiries
        </button>
      </div>
    );
  }

  const x = selected;
  const mailto = `mailto:${encodeURIComponent(x.email)}?subject=${encodeURIComponent(`Re: ${x.subject}`)}`;
  const details: [string, React.ReactNode][] = [
    ["Name", x.name],
    ["Phone", <a key="p" href={`tel:${x.phone.replace(/[^\d+]/g, "")}`} className="text-accent hover:underline">{x.phone}</a>],
    ["Email", <a key="e" href={mailto} className="break-all text-accent hover:underline">{x.email}</a>],
    ["Machine type", x.machine_type ?? "—"],
    ["Received", formatReceived(x.created_at)],
  ];

  return (
    <>
      <Breadcrumb backLabel="Enquiries" onBack={() => navigate("/enquiries")} current={x.subject} />
      <div className="grid gap-6 p-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-6">
          <Panel title={x.subject}>
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[140px_minmax(0,1fr)]">
              {details.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="font-medium text-slate-900">{v}</dd>
                </div>
              ))}
            </dl>
            <div>
              <p className="mb-1.5 text-sm text-slate-500">Message</p>
              <div className="whitespace-pre-wrap rounded-md bg-slate-50 p-4 text-sm leading-relaxed text-slate-900">{x.message ?? "(no message)"}</div>
            </div>
          </Panel>
        </div>
        <div className="space-y-6">
          <MetaBox title="Reply">
            <div className="flex flex-col gap-2">
              <a href={`tel:${x.phone.replace(/[^\d+]/g, "")}`} className={btnSecondary}>
                <Phone size={15} aria-hidden="true" /> Call
              </a>
              <a href={`https://wa.me/${whatsappNumber(x.phone)}`} target="_blank" rel="noreferrer" className={btnSecondary}>
                <MessageCircle size={15} aria-hidden="true" /> WhatsApp
              </a>
              <a href={mailto} className={btnSecondary}>
                <Mail size={15} aria-hidden="true" /> Email
              </a>
            </div>
          </MetaBox>
          <MetaBox title="Status">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Owner email</span>
              <EmailBadge status={x.email_status} />
            </div>
            {x.email_status === "failed" && x.email_error ? <p className="break-words text-xs text-red-700">{x.email_error}</p> : null}
            {x.email_status === "sent" && x.email_sent_at ? <p className="text-xs text-slate-500">Sent {formatReceived(x.email_sent_at)}</p> : null}
            <div className="flex flex-wrap gap-2 pt-1">
              {x.email_status !== "sent" && !(x.email_status === "pending" && Date.now() - new Date(x.created_at).getTime() < 2 * 60 * 1000) ? (
                <button type="button" onClick={() => void resend(x)} disabled={resending} className={btnSecondary}>
                  {resending ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <RefreshCw size={15} aria-hidden="true" />} Resend email
                </button>
              ) : null}
              <button type="button" onClick={() => void setRead(x, !x.is_read)} className={btnSecondary}>
                {x.is_read ? "Mark unread" : "Mark read"}
              </button>
            </div>
          </MetaBox>
          <button
            type="button"
            onClick={async () => {
              if (await remove(x)) navigate("/enquiries");
            }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-red-600 hover:underline"
          >
            <Trash2 size={15} aria-hidden="true" /> Delete enquiry
          </button>
        </div>
      </div>
    </>
  );
};

export default EnquiryManager;
