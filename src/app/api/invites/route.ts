import { NextResponse } from "next/server";
import { Resend } from "resend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type InvitePayload = {
  groupName: string;
  invites: Array<{
    inviteId: string;
    email: string;
    inviteLink: string;
  }>;
};

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as InvitePayload;
    const resendApiKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.RESEND_FROM_EMAIL;

    if (!payload?.groupName || !Array.isArray(payload?.invites)) {
      return NextResponse.json(
        { ok: false, error: "Invalid invite payload" },
        { status: 400 }
      );
    }

    if (!resendApiKey || !fromEmail) {
      return NextResponse.json({
        ok: true,
        sentInviteIds: [],
        emailMode: "dry_run_no_resend_env",
      });
    }

    const resend = new Resend(resendApiKey);
    const sentInviteIds: string[] = [];

    for (const invite of payload.invites) {
      if (!invite.email) continue;

      await resend.emails.send({
        from: fromEmail,
        to: invite.email,
        subject: `You're invited to join ${payload.groupName} on TrustSplit`,
        text: `You've been invited to join "${payload.groupName}" on TrustSplit.\n\nAccept invite: ${invite.inviteLink}\n\nIf this wasn't expected, you can ignore this email.`,
      });

      sentInviteIds.push(invite.inviteId);
    }

    return NextResponse.json({
      ok: true,
      sentInviteIds,
      emailMode: "resend",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to send invites";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
