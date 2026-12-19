import type { AppState, Game, RoadmapPhase, StudyEntry } from '../types'
import { DEFAULT_GM_THRESHOLD_LP, rankToScore, scoreToRank, uid } from './utils'

const daysAgo = (d: number, h: number, m = 0) => {
  const dt = new Date()
  dt.setDate(dt.getDate() - d)
  dt.setHours(h, m, 0, 0)
  return dt.toISOString()
}

export function createMockGames(): Game[] {
  const base = { isMock: true as const }
  return [
    {
      ...base,
      id: uid(),
      date: daysAgo(3, 18, 10),
      champion: 'Rengar',
      enemyJungler: 'Lee Sin',
      result: 'W',
      lpChange: 21,
      firstClear: 202,
      duration: 26 * 60 + 41,
      microGoalScore: 4,
      mental: 'Skupiony',
      earlyGameNotes:
        'Full clear bot→top, Lee startował red i poszedł na lvl3 gank bot. Zobaczyłem go na wardzie supporta o 2:55, przeszedłem na jego blue i ukradłem krugi. Pierwszy gank top na 4:10 przy slow-pushu — flash + kill.',
      deathTags: ['Brak trackingu'],
      deathNote: 'Zginąłem na 7:30 w river — Lee wrócił do topside, a ja założyłem że jest bot.',
      takeaway: 'Po zobaczeniu junglera na jednej stronie licz 45 s do jego powrotu — nie wchodź w river bez info.',
      blockId: 'mock-block-1',
    },
    {
      ...base,
      id: uid(),
      date: daysAgo(3, 18, 50),
      champion: 'Rengar',
      enemyJungler: 'Viego',
      result: 'L',
      lpChange: -19,
      firstClear: 211,
      duration: 31 * 60 + 5,
      microGoalScore: 2,
      mental: 'Neutralny',
      earlyGameNotes:
        'Viego invadeował mój raptory o 3:30, bo bot nie miał prio. Straciłem kampy i 2 levele różnicy. Zamiast oddać stronę, poszedłem walczyć 1v1 przy jego scuttlu.',
      deathTags: ['Greedy invade', 'Brak prio'],
      deathNote: 'Wszedłem na jego topside bez prio mida — mid Viego przyszedł pierwszy, 2v1.',
      takeaway: 'Invade tylko gdy 2 najbliższe linie mają prio. W innym wypadku cross-map: oddaj stronę, weź jego kampy po drugiej.',
      blockId: 'mock-block-1',
    },
    {
      ...base,
      id: uid(),
      date: daysAgo(3, 19, 35),
      champion: 'Nidalee',
      enemyJungler: 'Graves',
      result: 'W',
      lpChange: 22,
      firstClear: 196,
      duration: 27 * 60 + 12,
      microGoalScore: 4,
      mental: 'Skupiony',
      earlyGameNotes:
        'Szybki clear 3:16 z leashem. Graves full clear — ja zrobiłem scuttle na 3:20 i dive top z Renekton z prio. Kontrolowałem tempo: obie scuttle pod mną, pierwszy drake o 5:10.',
      deathTags: ['Mechanika'],
      deathNote: 'Spudłowany spear przy dive — wszedłem w cougarze bez marka i Graves mnie zbursteował.',
      takeaway: 'Nie commituj w cougara bez trafionego spear/marka na celu — w innym wypadku kitkuj w human.',
      blockId: 'mock-block-1',
    },
    {
      ...base,
      id: uid(),
      date: daysAgo(1, 20, 0),
      champion: 'Nidalee',
      enemyJungler: 'Kindred',
      result: 'W',
      lpChange: 20,
      firstClear: 199,
      duration: 25 * 60 + 48,
      microGoalScore: 5,
      mental: 'Skupiony',
      earlyGameNotes:
        'Kindred ma słaby early — zaplanowałem level-2 invade na jej red razem z bot laneem. Zabrany red + kill na Kindred. Potem zdusiłem jej marki: wardowałem jej camp-y i ganki zawsze na stronę, gdzie spawnowała się marka.',
      deathTags: [],
      deathNote: '',
      takeaway: 'Plan na pierwsze 3 minuty działa — rób go w lobby (ścieżka + gdzie gank + gdzie invade).',
      blockId: 'mock-block-2',
    },
    {
      ...base,
      id: uid(),
      date: daysAgo(1, 20, 40),
      champion: 'Rengar',
      enemyJungler: 'Graves',
      result: 'L',
      lpChange: -18,
      firstClear: 214,
      duration: 33 * 60 + 20,
      microGoalScore: 3,
      mental: 'Zmęczony',
      earlyGameNotes:
        'Wolny clear 3:34 przez złe kitowanie krugów. Graves był 1 level wyżej i invadeował moje wolfy. Zrobiłem recall o 5:40 z 1100 golda zamiast dokończyć kampy i zgubiłem sync z drakem.',
      deathTags: ['Zły recall', 'Brak trackingu'],
      deathNote: 'Recall bez pushniętej linii mida — wróciłem na drake, Graves był już tam z midem.',
      takeaway: 'Recall timing planuj pod obiekt: 60 s przed spawnem drake musisz być na mapie z itemem.',
      blockId: 'mock-block-2',
    },
    {
      ...base,
      id: uid(),
      date: daysAgo(1, 21, 25),
      champion: 'Rengar',
      enemyJungler: 'Lee Sin',
      result: 'W',
      lpChange: 21,
      firstClear: 200,
      duration: 28 * 60 + 2,
      microGoalScore: 4,
      mental: 'Neutralny',
      earlyGameNotes:
        'Startowałem topside, żeby ganknąć Darius po lvl3 z prio. Lee w tym czasie poszedł bot i oddał dwa kille. Trade objective: herald za drake. Domknąłem grę przez baron + split bot.',
      deathTags: ['Brak prio'],
      deathNote: 'Contest scuttle botside bez prio — Lee + support wyszli pierwsi.',
      takeaway: 'Scuttle tylko z prio na linii przy rzece; jeśli brak — weź drugi scuttle lub kampy.',
      blockId: 'mock-block-2',
    },
  ]
}

export function createMockStudy(): StudyEntry[] {
  return [
    {
      id: uid(),
      date: daysAgo(2, 17),
      url: 'https://www.youtube.com/results?search_query=challenger+rengar+jungle',
      title: 'Challenger Rengar — pathing vs Lee Sin',
      matchup: 'Lee Sin',
      notes: 'Rengar odpuszcza scuttle 3:15, robi krugi i czeka na Lee na lvl4. Lee wygrywa lvl 2–3, Rengar od lvl 6 + 1 item.',
      isMock: true,
    },
  ]
}

export function createDefaultPhases(): RoadmapPhase[] {
  return [
    {
      id: 'phase-1',
      title: 'Fundamenty',
      monthStart: 1,
      monthEnd: 3,
      targetRank: 'Diamond IV',
      focus: ['Pierwszy clear < 3:20', 'Tracking wrogiego junglera', 'Stały pathing pod prio linii'],
      kpiType: 'avgClear',
      kpiTarget: 200,
    },
    {
      id: 'phase-2',
      title: 'Snowball',
      monthStart: 4,
      monthEnd: 7,
      targetRank: 'Master 0 LP',
      focus: ['Wave states i timing ganków', 'Invade’y z prio', 'Konwersja leada w obiekty'],
      kpiType: 'greedyInvades',
      kpiTarget: 1,
    },
    {
      id: 'phase-3',
      title: 'Zero dead time',
      monthStart: 8,
      monthEnd: 12,
      targetRank: 'GM 1500 LP',
      focus: ['Zero dead time na mapie', 'Zamykanie gier < 28 min', 'Kontrola obiektów i tempa'],
      kpiType: 'avgWinDuration',
      kpiTarget: 28 * 60,
    },
  ]
}

const START_RANK = { tier: 'Emerald', division: 'III', lp: 50 } as const

export function createDefaultState(withMock = true): AppState {
  const games = withMock ? createMockGames() : []
  const net = games.reduce((s, g) => s + g.lpChange, 0)
  const startDate = new Date()
  startDate.setDate(startDate.getDate() - 4)
  return {
    version: 1,
    // Nieruszane dane demo mają epoch, aby na nowym urządzeniu nie nadpisały prawdziwego Gista
    updatedAt: withMock ? '1970-01-01T00:00:00.000Z' : new Date().toISOString(),
    startDate: startDate.toISOString(),
    startRank: { ...START_RANK },
    gmThresholdLp: DEFAULT_GM_THRESHOLD_LP,
    phases: createDefaultPhases(),
    rank: scoreToRank(rankToScore({ ...START_RANK }, DEFAULT_GM_THRESHOLD_LP) + net, DEFAULT_GM_THRESHOLD_LP),
    weeklyGoal: 'Pierwszy clear < 3:20 w każdej grze + ping pozycji wrogiego junglera przed 3:30.',
    session: { blockId: uid(), startedAt: new Date().toISOString() },
    games,
    study: withMock ? createMockStudy() : [],
  }
}
