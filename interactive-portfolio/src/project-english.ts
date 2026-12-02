import type { Project } from "./data";

type Step = [label: string, value: string];
type Chapter = [title: string, lead: string, images: string[], steps: Step[], source: string];
type CaseCopy = {
  title: string;
  category: string;
  summary: string;
  role: string;
  team?: string;
  outcome: string;
  artwork: string[];
  source: string;
  chapters: Chapter[];
};

const copy: Record<string, CaseCopy> = {
  "01": {
    title: "Blind Box Movie Picker",
    category: "Interaction design",
    summary: "Answer three questions to narrow the field, then go from a recommendation to film details and viewing options.",
    role: "Liang Xiaoyu · Individual course project",
    outcome: "The high-fidelity prototype covers the preference quiz, reveal, replacement suggestions, film details and cinema booking, with empty and error states.",
    artwork: ["Home", "Preference quiz", "Blind-box reveal", "Film details"],
    source: "Blind Box Movie Picker design report and high-fidelity demonstration",
    chapters: [
      ["Find the point of hesitation", "The research broke movie choice into discovery, verification and action. Three low-fidelity concepts explored hesitation and group coordination.",
        ["A · Blind-box recommendation", "B · Synchronized watch party", "C · Decide together"],
        [["Research", "Desk research, one semi-structured interview and task walkthroughs on Douban, Maoyan and Douyin."],
          ["Observation", "The platforms handled reputation checks, ticketing and discovery separately. Switching added work to the decision."],
          ["Concepts", "A recommended one film after three questions, B used a synchronized room, and C used a group vote. The later prototype developed A."]],
        "Movie discovery and viewing decisions research, pp. 4, 13, 21–23 · Three low-fidelity concepts, pp. 1–3"],
      ["Make the reveal part of a complete flow", "Paper sketches organized the screens. The information architecture and task flow mapped navigation, replacement suggestions and viewing options.",
        ["Paper prototype · Screen relationships", "Original information architecture", "Original main task flow"],
        [["Input", "Mood, available time and company narrow the options."],
          ["Decision", "After the reveal, try another film with the same preferences, answer again or open the details."],
          ["Follow-through", "Choose online viewing or cinema seats. After watching, log it and keep a record of the pick."]],
        "Project sketches · Information architecture · Main task flow"],
    ],
  },
  "02": {
    title: "VoyageNest",
    category: "Industrial design",
    summary: "An electrically assisted cart combines transport and portable power for family camping.",
    role: "Liang Xiaoyu worked on competitive research, human factors, colorways and an AI-assisted beetle concept. Contributions also included sketches, concept reviews, the storyboard and horizontal presentation board.",
    team: "Liang Xiaoyu, Zhou Yang, Zheng Haoyu and Tu Xicheng",
    outcome: "The concept puts a rounded enclosure, four-wheel base, integrated handle and visible power display together. Capacity and range are design targets awaiting testing.",
    artwork: ["VoyageNest concept rendering", "Cart and campsite renderings"],
    source: "MAKEYO portable power cart design report and team workflow",
    chapters: [
      ["From departure to pack-up", "The family camping journey surfaced friction around transport and power, bringing both into the same product brief.",
        ["Journey map · Departure, use and pack-up", "Storyboard · Transport, setup and power"],
        [["Departure", "Account for the trip from the car to the campsite, where carrying a conventional battery adds weight."],
          ["At camp", "Placement, reading the charge and connecting devices make visible status and findable ports important."],
          ["Pack-up", "The usage scenario includes cleaning and packing. The proposed enclosure can be rolled away."]],
        "MAKEYO portable power cart design report, pp. 11, 18 and 29"],
      ["Two form studies converge on a four-wheel enclosure", "An angular body and a beetle-inspired concept explored wheel arches, handles, lights and access.",
        ["Concept one · Body lines, lights and arches", "Concept two · Beetle-inspired form", "Selected concept · Rounded body and handle"],
        [["Concept one", "Angled cuts and wheel arches layered a rounded volume."],
          ["Concept two", "The beetle suggested full surfaces, an antenna-like handle and wing-like opening. The exploration used AI-assisted concept visuals."],
          ["Convergence", "The chosen concept uses four wheels, an integrated handle, a power display and a two-tone housing."]],
        "MAKEYO portable power cart design report, pp. 19–21 · Team workflow"],
      ["Develop the model and explain the structure", "Further modeling adjusted the enclosure and proportions. Dimensions and detail views show parts, ports and the display.",
        ["Modeling iterations", "Concept dimensions and colorways", "Parts, display and connection ports"],
        [["Modeling", "The report shows a move from flatter surfaces to a fuller enclosure with added detail."],
          ["Structure and controls", "The project includes engineering views, dimensions, UI and a usage storyboard."],
          ["Concept status", "Dimensions, capacity and range come from the concept material. Measurements still need verification."]],
        "MAKEYO portable power cart design report, pp. 22–24, 29–30 · Technical drawings and Rhino source"],
    ],
  },
  "03": {
    title: "Peacock Legends",
    category: "Cultural product design",
    summary: "A board game inspired by the Dai Peacock Princess story brings Yunnan dialects and local knowledge into turns, cards and scoring.",
    role: "Team project. Liang Xiaoyu’s specific contributions remain to be confirmed.",
    team: "Liang Xiaoyu, Tu Xicheng and Zheng Haoyu",
    outcome: "The concept includes a board, player pieces, a case and dialect cards. The source materials document the rules and renderings.",
    artwork: ["Case, board and cards", "Character piece renderings"],
    source: "Peacock Legends design report, exhibition board and project assets",
    chapters: [
      ["Turn the peacock motif into characters and pieces", "The course presentation explored a Yunnan sound concept. The board game organized characters, patterns and props around the Peacock Princess legend.",
        ["Research · Peacock imagery", "Development · Character and piece sketches", "Character piece renderings"],
        [["Cultural starting point", "The peacock and the story of Prince Zhaoshutun and the Peacock Princess inform the setting and visual identity."],
          ["Character design", "Several sketches of the same piece lead into costumes, props and renderings."],
          ["Material ideas", "The report proposes materials for the pieces, board and cards. Prototype and fabrication records are still missing."]],
        "Yunnan sound and Peacock Legends course presentation · Design report, pp. 9, 13, 17–22"],
      ["Make dialect a recurring game event", "Tile colors determine which card players draw. Coins connect those events to the winning condition.",
        ["Board · Route and event tiles", "Dialect cards · Spoken tasks", "Rules · Dice, wheels and scoring"],
        [["Start", "Choose a piece at the Peacock Temple and take turns rolling forward."],
          ["Trigger", "Dark green means a Yunnan trivia question, light green a dialect prompt, and white no action. Special locations trigger a wheel."],
          ["Score", "Events award or deduct coins. Either the first to ten or the most coins after a set time wins."]],
        "Peacock Legends design report, p. 16 · Board and dialect card renderings"],
    ],
  },
  "04": {
    title: "CampusSphere",
    category: "Visual and interface design",
    summary: "Familiar objects such as seats, maps and shields communicate campus spaces, collaboration and data permissions.",
    role: "Course exhibition board. Individual credit remains to be confirmed.",
    outcome: "The board presents 12 icons, state rules and a campus home screen. Recognition rates on the board are illustrative values.",
    artwork: ["Twelve functional icons", "Icon states and color rules", "Campus home screen"],
    source: "CampusSphere icon system exhibition board",
    chapters: [
      ["Translate each function into a recognizable symbol", "Group features by campus tasks, then pair a familiar object with a detail that explains the function.",
        ["Semantics · Primary object and supporting cue", "Sketches · Alternatives for the same function", "Application · Permission request screen"],
        [["Group", "Sort features into campus spaces, study collaboration, services and data permissions."],
          ["Explore", "A chair signifies a seat and a clock adds timing. A shield and clock together suggest a permission expiry."],
          ["Apply", "Define silhouettes and state colors and then use them in home and secondary screens. The recognition table uses example values."]],
        "CampusSphere exhibition board · Feature groups, semantics, sketches, specifications and UI"],
    ],
  },
  "05": {
    title: "Neck Massager Research",
    category: "Product research",
    summary: "Desk work, breaks and bedtime scenarios inform the definition of a neck massager for frequent users.",
    role: "Liang Xiaoyu · Research presentation",
    outcome: "The concept requirements cover fit, light weight, low noise, timing, adjustable intensity and heat. The deliverable is research and product definition.",
    artwork: ["Illustration from the research report", "Product definition page"],
    source: "Neck massager design research, pp. 1 and 38",
    chapters: [
      ["Translate wearing situations into requirements", "The report compares user groups and existing products, then turns workplace expectations for fit, quietness and ease of use into requirements.",
        ["Product comparison · Features and trade-offs", "Desk-work scenario", "Journey before, during and after use"],
        [["Group", "Compare frequent users, people trying the category and hesitant buyers. The product definition focuses on frequent users."],
          ["Compare", "Review fit, noise, intensity and battery life across competing products and typical usage."],
          ["Specify", "Workplace concerns inform requirements for quiet operation, light weight, neck fit, timing and adjustable intensity."]],
        "Neck massager design research, pp. 6, 9, 12, 29 and 32–38"],
    ],
  },
  "06": {
    title: "Gaming Chair Concepts",
    category: "Form and structure exploration",
    summary: "Compare backrests, armrests, cushioning and colorways, then explore how components might move together during recline.",
    role: "Group three concept collection. Individual roles and image provenance remain to be confirmed.",
    outcome: "The collection includes front and side concepts, color and material directions and a reclining mechanism diagram. Validation records are still missing.",
    artwork: ["Front and side concept views", "Colorway explorations"],
    source: "Product Design · Group Three",
    chapters: [
      ["Compare form, upholstery and recline", "The collection documents several forms, upholstery variations and conceptual reclining relationships.",
        ["Form studies · Back, seat and arm proportions", "Color and material direction · Cloud Velvet", "Structure · Reclining relationship"],
        [["Form", "Compare backrest curves, headrests and side wings to see how the forms change the visual mass and support areas."],
          ["CMF", "Color blocks, upholstery surfaces and stitching change the character of similar forms."],
          ["Structure", "A diagram shows a possible reclining movement. The material does not establish selection order, testing or individual contributions."]],
        "Product Design · Group Three, pp. 2, 4, 12, 16, 20–21"],
    ],
  },
  "07": {
    title: "CINIS",
    category: "Interaction design · Habit building",
    summary: "Turn everyday goals into trials, combining task completion, focus sessions and character progression.",
    role: "High-fidelity Figma design supplied by Liang Xiaoyu. Specific contributions remain to be confirmed.",
    outcome: "Traveler, Knight and Abyss share task and stage structure, with different characters and visual themes. The growth page tracks experience and achievements.",
    artwork: ["Traveler home", "Knight home", "Abyss home", "Personal growth"],
    source: "Cinis Flow v11 in Figma",
    chapters: [
      ["Go from setting a goal to completing a task", "Starting, configuration and execution form one path. Goal settings establish the pace, while the home screen advances today’s work.",
        ["Choose a character", "Create a goal", "Challenge settings", "Focus timer", "Check-in feedback"],
        [["Set up", "Choose a character, name the goal, set frequency and daily tasks, and optionally enable reminders."],
          ["Execute", "Open a task from today’s list. Pause the focus timer as needed and see the state change on completion."],
          ["Feedback", "The check-in displays the result with XP and Soulfire."]],
        "Cinis Flow v11 in Figma · P01b, N02, P12, P13 and P11b"],
      ["Finish a stage or return after a break", "Progress, results and returning are reachable states. Each supports an appropriate next action.",
        ["Stage progress", "Stage results", "Confirm early exit", "Return after a break"],
        [["In progress", "The progress page shows the current stage. Settings allow pausing, changing the plan or ending it."],
          ["At the end", "Results show current Soulfire, completion, permanent XP and titles separately."],
          ["On return", "Keep permanent XP, titles and history. Restart or begin with just one task."]],
        "Cinis Flow v11 in Figma · P12, P14, P15, P16 and P39"],
    ],
  },
};

export function englishProject(project: Project): Project {
  const { chapters, artwork, ...details } = copy[project.id];
  return {
    ...project,
    ...details,
    art: project.art.map((image, index) => ({ ...image, caption: artwork[index] })),
    chapters: project.chapters.map((chapter, index) => {
      const [title, lead, captions, steps, source] = chapters[index];
      return {
        ...chapter, title, lead, source,
        art: chapter.art.map((image, artIndex) => ({ ...image, caption: captions[artIndex] })),
        steps: steps.map(([label, value]) => ({ label, value })),
      };
    }),
  };
}
