# Riverside Community Hub — Client Handover

This guide explains how to use the hub, for members, staff and admins.

## Public visitors

Anyone can:
1. Read the home page, including current programmes and the donation drive's progress.
2. Browse rooms and equipment, and see when each one is already booked.
3. Make a donation, once-off or as a monthly pledge. Donors can stay anonymous.
4. Sign up for a membership account.

## Members

1. **Sign up**, then click the link in the verification email and log in.
2. Open **Dashboard** to see your membership tier and its expiry date.
3. **Book a room or equipment.** Choose the resource and a start and end time, then send the request. The weekly calendar shows which times are already taken.
4. Your request shows as **Pending** until staff respond. You get a notification under **Notifications** when it is **Approved** or **Rejected**. You can **cancel** an upcoming booking yourself.
5. **ID document.** Upload a copy of your ID (PDF, JPG or PNG, up to 5 MB). Only you and Riverside staff can open it. You can replace or remove it at any time.
6. Keep your name and phone number up to date under **Your details**.

If your membership has **expired**, you cannot request new bookings. Ask the front desk to renew it.

## Staff

Staff accounts are set up by an admin (see below). Staff log in on the normal **Log in** page, then click **Manage** in the top menu.

- **Overview**:
  - Active members.
  - Memberships expiring in the next 30 days.
  - Pending bookings.
  - A chart of this month's bookings per room or item.
- **Bookings**: open the **Pending** tab and approve or reject each request. The member is notified automatically. Two approved bookings can never overlap; the system blocks that.
- **Members**:
  - Search by name or email.
  - Filter by tier, membership status or role.
  - Click **View** to open a member's uploaded ID document. The link works for one minute, for privacy.
- **Resources**: add rooms or equipment, edit capacity and descriptions, and hide items that are out of use. Hidden items keep their booking history.

## Admins

Admins can do everything staff can, plus:
- **Renew memberships**: in **Members**, choose **Manage** next to a person, then pick a tier and a number of months. A lapsed membership restarts from today. An active one is extended from its current expiry date.
- **Change roles**: make someone staff or admin, or change them back to member. Admins cannot change their own role, so there is always at least one admin.
- **Programmes**:
  - Add, edit, hide or show programmes on the public home page.
  - **Add image** uploads a photo (JPG, PNG or WebP, up to 2 MB). You can also replace or remove it.
- **Donations**: see every donation and click **Download CSV** to export them for reporting.

## Membership expiry

Every membership has an expiry date, which is shown on the member's dashboard and in the member list.
- Memberships are marked **expiring soon** 30 days before they end.
- After they end they are marked **expired**, and the member cannot make new bookings.
- Renewal is done by an admin at the front desk. Online payment is not included.

## Donations

The hub records donations and monthly pledges. It does not process card payments; a payment provider can be added later as a separate integration.

## Security and privacy

- Supabase Auth handles passwords and email verification.
- Database rules (Row Level Security) decide who can see and change each record and file. They apply even if someone bypasses the website.
- ID documents are stored privately and opened only through short-lived links.
- Secret keys are kept in environment variables and never sent to the browser.
