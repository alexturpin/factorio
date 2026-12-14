import { Title, UnstyledButton } from "@mantine/core"
import {
  IconArrowUpRight,
  IconBuildingFactory2,
  IconPencilRuler,
  IconFlask,
  IconRobot,
} from "@tabler/icons-react"

import classes from "./Chat.module.css"

const prompts = [
  {
    Icon: IconPencilRuler,
    label: "Blueprint",
    text: "Can I get a simple blueprint for red science?",
  },
  {
    Icon: IconBuildingFactory2,
    label: "Production",
    text: "How many steel furnaces fill a red belt with iron plates?",
  },
  {
    Icon: IconFlask,
    label: "Research",
    text: "What do I need to unlock the electromagnetic plant?",
  },
  { Icon: IconRobot, label: "Equipment", text: "Can I fit a personal roboport MK2 in a tank?" },
]

export function Heading() {
  return (
    <header className={classes.heading}>
      <svg
        width="252"
        height="102"
        viewBox="0 0 252 102"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <g opacity=".42" strokeWidth="1.2">
          <path d="M5 88h242M26 92h30m126 0h37M29 38h7m-3.5-3.5v7m179-14h7m-3.5-3.5v7M88 10h5m-2.5-2.5v5" />
          <path strokeDasharray="3 5" d="M72 53a57 57 0 0 1 107 0" />
        </g>
        <rect x="23" y="74" width="206" height="14" rx="7" fill="var(--mantine-color-body)" />
        {Array.from({ length: 12 }, (_, i) => (
          <circle key={i} cx={32 + i * 17} cy="81" r="3" strokeWidth="1.4" />
        ))}
        {[39, 170].map((x) => (
          <g key={x} transform={`translate(${x} 55)`}>
            <rect width="25" height="18" rx="2" fill="currentColor" fillOpacity=".13" />
            <path d="m4 4 17 10m0-10L4 14" strokeWidth="1.4" />
          </g>
        ))}
        <path d="M75 63l4 4-4 4m7-8 4 4-4 4m60-8 4 4-4 4m7-8 4 4-4 4" opacity=".7" />
        <g fill="var(--mantine-color-body)">
          <path d="M106 60 124 21l14 6-17 37zM137 17l45 14-3 11-51-10z" />
          <path d="M134 24l43 12m-46-11-17 35" strokeWidth="1.3" />
          <path d="M98 74v-7h33v7zM103 67v-7a11.5 11.5 0 1 1 23 0v7z" />
          <circle cx="114.5" cy="59" r="5" />
          <circle cx="132" cy="24" r="10" />
          <circle cx="132" cy="24" r="4" fill="currentColor" />
          <path d="M176 40l-8 7v8m17-15 10 7v8" />
          <circle cx="181" cy="37" r="6" />
        </g>
      </svg>
      <Title order={2} className={classes.title}>
        What are we building?
      </Title>
    </header>
  )
}

export function Starters({ choose }: { choose: (value: string) => void }) {
  return (
    <div className={classes.starters}>
      {prompts.map(({ Icon, label, text }) => (
        <UnstyledButton key={label} className={classes.prompt} onClick={() => choose(text)}>
          <Icon size={18} stroke={1.8} aria-hidden />
          <strong>{label}</strong>
          <IconArrowUpRight size={15} stroke={1.7} aria-hidden />
          <span>{text}</span>
        </UnstyledButton>
      ))}
    </div>
  )
}
