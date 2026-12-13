/**
 * Learn library content. Written for this POC; educational only, not advice.
 * Each step has a diagram key rendered by components/learn/Diagram.tsx.
 */
export type DiagramKey =
  | "brain" | "ostrich" | "loop" | "flow" | "default" | "pots"
  | "cushion" | "runway" | "shield" | "tax-now" | "growth" | "rules" | "ritual" | "peak-end";

export interface LessonStep { title: string; body: string; diagram: DiagramKey }
export interface Lesson { slug: string; title: string; summary: string; minutes: number; steps: LessonStep[] }

export const LESSONS: Lesson[] = [
  {
    slug: "your-brain-on-money",
    title: "Your Brain on Money",
    summary: "Why money can feel heavy, and why that's normal.",
    minutes: 4,
    steps: [
      {
        title: "Money feelings are body feelings",
        diagram: "brain",
        body: "When money feels stressful, your brain treats it a lot like a physical threat. Heart rate goes up, attention narrows, and planning gets harder. That reaction is not a character flaw. It is an old alarm system doing its job a little too loudly.",
      },
      {
        title: "The ostrich effect",
        diagram: "ostrich",
        body: "Researchers have found that people check their accounts less often when they expect bad news, and more often when markets are up. This is called the ostrich effect. Looking away feels safer in the moment, but it means small issues stay hidden until they grow.",
      },
      {
        title: "Avoidance loops",
        diagram: "loop",
        body: "Avoidance tends to feed itself. Not looking makes the unknown feel bigger, which makes looking feel harder next time. The way out is usually not willpower. It is making the act of looking smaller, shorter and more predictable.",
      },
      {
        title: "Money scripts",
        diagram: "brain",
        body: "Many of us carry money scripts: beliefs picked up from family and culture, like 'money is not something we talk about' or 'there is never enough'. Scripts are not facts. Noticing a script is the first step to choosing whether to keep it.",
      },
      {
        title: "Small and regular beats big and rare",
        diagram: "ritual",
        body: "A short, regular check-in with your money builds familiarity, and familiarity lowers the alarm. Ten calm minutes a week does more over a year than one stressful weekend of sorting everything out.",
      },
    ],
  },
  {
    slug: "why-automatic-saving-works",
    title: "Why Automatic Saving Works",
    summary: "Defaults, friction, and one less decision.",
    minutes: 4,
    steps: [
      {
        title: "Every decision costs a little",
        diagram: "flow",
        body: "Each time you have to decide to save, there is a small cost: you need to remember, find the energy, and choose saving over something more fun right now. Those small costs add up and often win.",
      },
      {
        title: "The power of the default",
        diagram: "default",
        body: "A default is what happens if you do nothing. Studies of workplace savings plans found that when people were enrolled automatically, far more of them ended up saving than when they had to opt in. The option stayed the same; only the default changed.",
      },
      {
        title: "Pay yourself first",
        diagram: "flow",
        body: "An automatic transfer that runs right after payday moves money before it can be spent. It works because it removes the decision from the busy part of your week. You set it once, then it repeats on its own.",
      },
      {
        title: "Earmarked pots",
        diagram: "pots",
        body: "Splitting savings into separate, named pots tends to work better than one big pool. When money has a label, like 'rainy day' or 'trip', it feels more costly to dip into it for something else.",
      },
      {
        title: "The honest caveat",
        diagram: "loop",
        body: "Automatic saving raises how much people save now, but some of the gain can fade when money is later withdrawn. That is why it helps to pause and remember what a pot is for before taking money out of it.",
      },
    ],
  },
  {
    slug: "emergency-fund-basics",
    title: "Emergency Fund Basics",
    summary: "A cushion for calm, not for crisis.",
    minutes: 4,
    steps: [
      {
        title: "What an emergency fund is",
        diagram: "cushion",
        body: "An emergency fund is money set aside for unexpected costs, like a car repair, a medical bill, or a gap between jobs. Its job is to stop a surprise from turning into debt.",
      },
      {
        title: "Measuring it in months",
        diagram: "runway",
        body: "A common way to think about an emergency fund is in months of essential expenses, sometimes called runway. If your essentials cost a certain amount each month, runway is how many of those months your fund could cover. Many educators mention three to six months as a general range.",
      },
      {
        title: "Starting small counts",
        diagram: "cushion",
        body: "A first milestone can be much smaller than months of expenses. Even a small starter cushion can cover a common surprise. Progress you can see tends to keep you going, so a visible first goal helps.",
      },
      {
        title: "Where it usually lives",
        diagram: "shield",
        body: "Emergency money is usually kept somewhere easy to reach and low risk, such as a savings or high-yield cash account, rather than in investments that can drop in value right when you need the money.",
      },
      {
        title: "Using it is the point",
        diagram: "runway",
        body: "Using your emergency fund for a real emergency is a success, not a failure. Afterwards you simply start refilling it. A pause before withdrawing for non-emergencies helps keep it ready for the moments it is meant for.",
      },
    ],
  },
  {
    slug: "what-a-roth-ira-is",
    title: "What a Roth IRA Is",
    summary: "A plain-language tour of one retirement account type.",
    minutes: 5,
    steps: [
      {
        title: "An account, not an investment",
        diagram: "pots",
        body: "A Roth IRA is a type of individual retirement account in the US. It is a container, not an investment itself. Inside it you can hold investments such as funds or cash.",
      },
      {
        title: "Tax now, not later",
        diagram: "tax-now",
        body: "With a Roth IRA, the money you put in has usually already been taxed. In exchange, qualified withdrawals in retirement, including growth, can generally come out tax-free. A traditional IRA works roughly the other way around.",
      },
      {
        title: "Growth over time",
        diagram: "growth",
        body: "Because investment growth inside the account can be tax-free when withdrawn under the rules, time matters. Money that stays invested for many years has more time to compound.",
      },
      {
        title: "There are rules and limits",
        diagram: "rules",
        body: "Roth IRAs have yearly contribution limits and income limits set by the IRS, and these change over time. There are also rules about when and how withdrawals qualify. The official IRS pages are the source of truth for current numbers.",
      },
      {
        title: "Whether it fits is personal",
        diagram: "rules",
        body: "Whether a Roth IRA suits someone depends on their income, taxes and goals. This lesson explains what it is, not whether you should open one. A qualified professional can help with personal decisions.",
      },
    ],
  },
  {
    slug: "the-ten-minute-ritual",
    title: "The Ten-Minute Ritual",
    summary: "Why a short weekly check-in ends on gratitude.",
    minutes: 3,
    steps: [
      {
        title: "Why weekly",
        diagram: "ritual",
        body: "A weekly rhythm is frequent enough that nothing gets too big, and rare enough that it does not take over your life. Most people in money research say they are open to a short weekly check-in.",
      },
      {
        title: "Just looking first",
        diagram: "ostrich",
        body: "The ritual starts by simply looking at your accounts, with no action required. Separating looking from fixing makes the first step much easier to take.",
      },
      {
        title: "One small thing",
        diagram: "flow",
        body: "Instead of a full money makeover, you choose one small action for the week. Small actions are easier to finish, and finishing builds confidence for the next one.",
      },
      {
        title: "Knowing the why",
        diagram: "brain",
        body: "Each step explains why it is there. Understanding the reason behind an action supports a sense of choice, and people stick with things they feel they chose.",
      },
      {
        title: "Ending on a good moment",
        diagram: "peak-end",
        body: "We tend to remember experiences by their most intense moment and by how they end. This is called the peak-end rule. Ending the ritual on gratitude means the memory you carry into next week is a kind one.",
      },
    ],
  },
];

export const getLesson = (slug: string) => LESSONS.find((l) => l.slug === slug);
