import {
  BoxIcon,
  CalendarIcon,
  ListIcon,
  PageIcon,
  PieChartIcon,
  TableIcon,
} from "@/icons";
import { TAILADMIN_DEMO_PREFIX } from "@/lib/tailadmin-demo";
import type { NavItem } from "./types";

const p = TAILADMIN_DEMO_PREFIX;

export const tailadminDemoNav: NavItem[] = [
  {
    icon: <CalendarIcon className="size-6" />,
    key: "calendar",
    label: "Calendar",
    path: `${p}/calendar`,
  },
  {
    key: "forms",
    label: "Forms",
    icon: <ListIcon className="size-6" />,
    subItems: [
      { key: "formElements", label: "Form elements", path: `${p}/form-elements` },
    ],
  },
  {
    key: "tables",
    label: "Tables",
    icon: <TableIcon className="size-6" />,
    subItems: [
      { key: "basicTables", label: "Basic tables", path: `${p}/basic-tables` },
    ],
  },
  {
    key: "pages",
    label: "Pages",
    icon: <PageIcon className="size-6" />,
    subItems: [
      { key: "blankPage", label: "Blank", path: `${p}/blank` },
    ],
  },
  {
    icon: <PieChartIcon className="size-6" />,
    key: "charts",
    label: "Charts",
    subItems: [
      { key: "lineChart", label: "Line chart", path: `${p}/line-chart` },
      { key: "barChart", label: "Bar chart", path: `${p}/bar-chart` },
    ],
  },
  {
    icon: <BoxIcon className="size-6" />,
    key: "uiElements",
    label: "UI elements",
    subItems: [
      { key: "alerts", label: "Alerts", path: `${p}/alerts` },
      { key: "avatar", label: "Avatars", path: `${p}/avatars` },
      { key: "badge", label: "Badge", path: `${p}/badge` },
      { key: "buttons", label: "Buttons", path: `${p}/buttons` },
      { key: "images", label: "Images", path: `${p}/images` },
      { key: "videos", label: "Videos", path: `${p}/videos` },
    ],
  },
];