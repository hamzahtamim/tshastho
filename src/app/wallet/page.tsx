"use client";
import InfoPage from "../_info/InfoPage";
import { useAuth } from "@/hooks/useAuth";
export default function Page(){
  const { user, loading } = useAuth() as any;
  const balBn = loading ? "ব্যালান্স যাচাই হচ্ছে…" : user ? "আপনি লগইন করা আছেন — আসল ব্যালান্স ও লেনদেন ড্যাশবোর্ডের ওয়ালেটে দেখুন।" : "লগইন করলে আপনার আসল ব্যালান্স ড্যাশবোর্ডে দেখা যাবে।";
  const balEn = loading ? "Checking your balance…" : user ? "You are signed in — see your real balance and transactions in the dashboard wallet." : "Log in to see your real balance in the dashboard.";
  return <InfoPage titleBn="আমার ওয়ালেট" titleEn="My Wallet" introBn="ব্যালান্স, ফেরত ও লেনদেন এক জায়গায়।" introEn="Balance, refunds and transactions in one place." sections={[["ব্যালান্স","Balance",balBn,balEn],["ফেরত","Refunds","অনুমোদিত ফেরত ওয়ালেটে যোগ হয়।","Approved refunds are added to your wallet."],["লেনদেনের ইতিহাস","Transaction history","প্রতিটি জমা ও খরচের রসিদ সংরক্ষিত থাকে।","A receipt is kept for every deposit and payment."]]}/>;
}
