import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  ArrowRight,
  Layers as Brand,
  Check,
  Unlink,
  FileSpreadsheet,
  WandSparkles,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "./landing.css";
import { apply, initial, invoices } from "./domain";

const params = new URLSearchParams(location.search);
const vi = params.has("lang")
  ? params.get("lang") === "vi"
  : document.referrer.split("?")[0].endsWith("/vi.html") ||
    navigator.language.startsWith("vi");
const t = (en: string, vn: string) => (vi ? vn : en);
document.documentElement.lang = t("en", "vi");
const source = "https://github.com/Anhvu1107/clearsheet-reconcile";
const guide = source + "#run-locally";
const publicPage = import.meta.env.MODE === "overview";
const enter = publicPage ? guide : "./app.html";
const flip = () => {
  const url = new URL(location.href);
  url.searchParams.set("lang", vi ? "en" : "vi");
  location.assign(url);
};
const product = "Clearsheet";
const openText = t("Open ledger", "Mở sổ đối soát");
function Action() {
  return (
    <a className="action" data-open href={enter}>
      {publicPage ? t("Run locally", "Hướng dẫn chạy") : openText}
      <ArrowRight size={19} />
    </a>
  );
}
const mark = (
  <a href="#start" className="wordmark">
    <Brand size={28} strokeWidth={2.25} />
    {product}
  </a>
);
function Header() {
  return (
    <header id="start">
      <nav className="wrap" aria-label={t("Main", "Điều hướng")}>
        {mark}
        <div className="links">
          <a href="#features">{t("Workflow", "Quy trình")}</a>
          <button
            className="lang"
            onClick={flip}
            aria-label={t("Tiếng Việt", "English")}
          >
            {t("VI", "EN")}
          </button>
          <a className="sign" href={publicPage ? source : enter}>
            {publicPage ? t("Source", "Mã nguồn") : t("Sign in", "Đăng nhập")}
            <ArrowUpRight size={16} />
          </a>
        </div>
      </nav>
    </header>
  );
}
function Foot() {
  return (
    <footer className="wrap">
      {mark}
      <span>
        {t("Interactive preview · Sample data", "Xem thử · Dữ liệu mẫu")}
      </span>
      <a href={source}>
        GitHub <ArrowUpRight size={15} />
      </a>
    </footer>
  );
}
const matched = apply(initial, { type: "match" }, 1);
function Landing() {
  const [done, set] = useState(false);
  const data = done ? matched : initial;
  return (
    <>
      <Header />
      <main className="wrap">
        <section className="statement">
          <h1>
            {t("Every payment,", "Đối soát")}{" "}
            <em>{t("accounted for.", "từng khoản thu.")}</em>
          </h1>
          <p>
            {t(
              "Match bank payments to invoices, investigate differences and export a ledger you can explain.",
              "Đối chiếu khoản thu với hóa đơn, kiểm tra chênh lệch và xuất sổ giao dịch kèm kết quả.",
            )}
          </p>
          <Action />
        </section>
        <figure>
          <figcaption>
            <span>
              <FileSpreadsheet />
              {t("Sample reconciliation", "Sổ đối soát mẫu")}
            </span>
            <button data-try onClick={() => set(!done)}>
              <WandSparkles size={16} />
              {done
                ? t("Reset example", "Đặt lại")
                : t("Auto-match", "Tự động ghép")}
            </button>
          </figcaption>
          <div className="balance">
            <strong data-result aria-live="polite">
              {Object.keys(data.links).length} / 7
            </strong>
            {t("payments matched", "khoản thu đã ghép")}
            <div>
              {initial.payments.map((p) => (
                <i key={p.id} className={data.links[p.id] ? "filled" : ""} />
              ))}
            </div>
          </div>
          {[initial.payments[0], initial.payments[3], initial.payments[2]].map(
            (p) => {
              const ref = data.links[p.id],
                inv = invoices.find((v) => v.ref === ref);
              return (
                <div className="record" key={p.id}>
                  <span>{p.id}</span>
                  <b>${(p.cents / 100).toFixed(2)}</b>
                  <div className={ref ? "yes" : "no"}>
                    {ref ? <Check size={16} /> : <Unlink size={15} />}
                  </div>
                  <span>{inv?.name || t("Review", "Kiểm tra")}</span>
                  <small>{ref || t("Unmatched", "Chưa ghép")}</small>
                </div>
              );
            },
          )}
        </figure>
        <section id="features">
          {[
            [
              t("Import", "Nhập dữ liệu"),
              t(
                "Paste a CSV of bank transactions. Preview duplicates before saving.",
                "Dán dữ liệu CSV và xem giao dịch trùng trước khi lưu.",
              ),
            ],
            [
              t("Reconcile", "Đối chiếu"),
              t(
                "Match exact references and amounts. Decide between invoices with the same value.",
                "Ghép đúng mã và số tiền. Tự chọn khi nhiều hóa đơn có cùng giá trị.",
              ),
            ],
            [
              t("Export", "Xuất sổ"),
              t(
                "Download a CSV with the invoice linked to each payment and flag open items.",
                "Tải bảng đối soát CSV để xem khoản nào đã ghép và khoản nào cần xử lý.",
              ),
            ],
          ].map(([h, p], i) => (
            <article key={h}>
              <b>0{i + 1}</b>
              <h2>{h}</h2>
              <p>{p}</p>
            </article>
          ))}
        </section>
      </main>
      <Foot />
    </>
  );
}

createRoot(document.getElementById("root")!).render(<Landing />);
