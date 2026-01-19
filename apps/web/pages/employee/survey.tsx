import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/router";
import { apiFetch } from "../../lib/api";
import { getUser } from "../../lib/auth";

export default function SurveyPage() {
  const router = useRouter();
  const [overall, setOverall] = useState(7);
  const [interest, setInterest] = useState(7);
  const [meaning, setMeaning] = useState(7);
  const [calm, setCalm] = useState(7);
  const [comfort, setComfort] = useState(7);
  const [overtime, setOvertime] = useState(7);
  const [energy, setEnergy] = useState(7);
  const [support, setSupport] = useState(7);
  const [speakUp, setSpeakUp] = useState(7);
  const [balance, setBalance] = useState(7);
  const [comment, setComment] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    const user = getUser();
    if (!user) {
      router.replace("/login");
    } else if (user.role !== "EMPLOYEE") {
      router.replace("/hr/dashboard");
    }
  }, [router]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setStatus(null);
    const response = await apiFetch("/mood", {
      method: "POST",
      body: JSON.stringify({
        overall,
        interest,
        meaning,
        calm,
        comfort,
        overtime,
        energy,
        support,
        speakUp,
        balance,
        comment
      })
    });

    if (!response.ok) {
      setStatus("Failed to submit mood.");
      return;
    }

    setComment("");
    setStatus("Thank you! Your check-in was saved.");
  };

  return (
    <div className="min-h-screen gradient-panel px-4 py-10">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-xl p-8 border border-amber-100">
        <h1 className="text-2xl font-semibold">Ежедневный опрос</h1>
        <p className="text-sm text-slate-600 mt-1">
          Данные видит только HR. Заполнение займет 10–15 секунд.
        </p>

        <form onSubmit={onSubmit} className="mt-6 space-y-5">
          <label className="block">
            <span className="text-sm text-slate-600">Как вы в целом чувствуете себя сегодня?</span>
            <input
              type="range"
              min={1}
              max={10}
              value={overall}
              onChange={(event) => setOverall(Number(event.target.value))}
              className="w-full"
            />
            <div className="text-sm">Эмоции сегодня: {overall}/10</div>
          </label>

          <label className="block">
            <span className="text-sm text-slate-600">
              Насколько вам интересно то, чем вы занимаетесь на работе сейчас?
            </span>
            <input
              type="range"
              min={1}
              max={10}
              value={interest}
              onChange={(event) => setInterest(Number(event.target.value))}
              className="w-full"
            />
            <div className="text-sm">{interest}</div>
          </label>

          <label className="block">
            <span className="text-sm text-slate-600">
              Насколько вы чувствуете смысл и ценность своей работы?
            </span>
            <input
              type="range"
              min={1}
              max={10}
              value={meaning}
              onChange={(event) => setMeaning(Number(event.target.value))}
              className="w-full"
            />
            <div className="text-sm">{meaning}</div>
          </label>

          <label className="block">
            <span className="text-sm text-slate-600">Насколько вы эмоционально спокойны сейчас?</span>
            <input
              type="range"
              min={1}
              max={10}
              value={calm}
              onChange={(event) => setCalm(Number(event.target.value))}
              className="w-full"
            />
            <div className="text-sm">{calm}</div>
          </label>

          <label className="block">
            <span className="text-sm text-slate-600">
              Насколько комфортной для вас является текущая рабочая нагрузка?
            </span>
            <input
              type="range"
              min={1}
              max={10}
              value={comfort}
              onChange={(event) => setComfort(Number(event.target.value))}
              className="w-full"
            />
            <div className="text-sm">{comfort}</div>
          </label>

          <label className="block">
            <span className="text-sm text-slate-600">
              Насколько вы успеваете выполнять задачи в рабочее время без переработок?
            </span>
            <input
              type="range"
              min={1}
              max={10}
              value={overtime}
              onChange={(event) => setOvertime(Number(event.target.value))}
              className="w-full"
            />
            <div className="text-sm">{overtime}</div>
          </label>

          <label className="block">
            <span className="text-sm text-slate-600">
              Насколько у вас хватает энергии на протяжении рабочего дня?
            </span>
            <input
              type="range"
              min={1}
              max={10}
              value={energy}
              onChange={(event) => setEnergy(Number(event.target.value))}
              className="w-full"
            />
            <div className="text-sm">{energy}</div>
          </label>

          <label className="block">
            <span className="text-sm text-slate-600">
              Насколько вы чувствуете поддержку со стороны команды или руководителя?
            </span>
            <input
              type="range"
              min={1}
              max={10}
              value={support}
              onChange={(event) => setSupport(Number(event.target.value))}
              className="w-full"
            />
            <div className="text-sm">{support}</div>
          </label>

          <label className="block">
            <span className="text-sm text-slate-600">
              Насколько свободно вы можете высказывать своё мнение на работе?
            </span>
            <input
              type="range"
              min={1}
              max={10}
              value={speakUp}
              onChange={(event) => setSpeakUp(Number(event.target.value))}
              className="w-full"
            />
            <div className="text-sm">{speakUp}</div>
          </label>

          <label className="block">
            <span className="text-sm text-slate-600">
              Насколько вам удаётся сохранять баланс между работой и личной жизнью?
            </span>
            <input
              type="range"
              min={1}
              max={10}
              value={balance}
              onChange={(event) => setBalance(Number(event.target.value))}
              className="w-full"
            />
            <div className="text-sm">{balance}</div>
          </label>

          <label className="block">
            <span className="text-sm text-slate-600">Комментарий (необязательно)</span>
            <textarea
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              rows={3}
            />
          </label>

          {status && <div className="text-sm text-emerald-600">{status}</div>}

          <button
            type="submit"
            className="bg-slate-900 text-white px-6 py-2 rounded-xl font-semibold"
          >
            Отправить
          </button>
        </form>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-100 bg-amber-50/60 px-4 py-3 text-sm text-slate-600">
          <span>We have an AI bot in Telegram — it will support you.</span>
          <a
            href="https://t.me/mood_timely_bot"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white transition hover:bg-emerald-700"
          >
            Open Telegram bot
          </a>
        </div>
      </div>
    </div>
  );
}
