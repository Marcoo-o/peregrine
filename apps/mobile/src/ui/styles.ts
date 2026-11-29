import { StyleSheet } from 'react-native'
import { fonted } from './fonts'
import { densified, scaled, type Density } from './scaleStyles'
import { SIZE, withAlpha, type Theme } from './theme'

/**
 * The look of the screens, made from the tokens of a theme. The same shapes as the desktop's: a page, what
 * stands out of it with a thin border, an accent for what can be done and for what is chosen, a tint of
 * red for what went wrong. Nothing here names a colour: they all come from the palette.
 */
function createStyles({ colors }: Theme) {
  const field = {
    minHeight: SIZE.target,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: SIZE.radius,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.text
  } as const

  const button = {
    minHeight: SIZE.target,
    borderRadius: SIZE.radius,
    borderWidth: 1,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center'
  } as const

  return StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.background, paddingHorizontal: SIZE.padding, paddingTop: SIZE.gap },
    fill: { flex: 1 },
    // A screen that is a list is full width: the head and the bar reach the edges, and each row keeps its own space.
    // The line over a list that is narrowed, what a list says when it is empty, and the way from the search of a list to the search of everything.
    activeFilter: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: SIZE.padding, minHeight: 44 },
    activeFilterText: { flex: 1, fontSize: 13, color: colors.muted },
    activeFilterReset: { minHeight: 44, justifyContent: 'center' },
    activeFilterResetText: { fontSize: 13, fontWeight: '800', color: colors.accent },
    empty: { alignItems: 'center', paddingHorizontal: 32, paddingVertical: 48, gap: 6 },
    emptyIcon: { width: 84, height: 84, borderRadius: 28, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
    emptyTitle: { fontSize: 19, fontWeight: '800', color: colors.text, textAlign: 'center' },
    emptyText: { fontSize: 15, color: colors.muted, textAlign: 'center', marginBottom: 8 },
    searchAll: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: SIZE.padding, backgroundColor: colors.accentSoft },
    searchAllText: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.accent },
    // The head of a list while messages are chosen: in the accent, with how many and the way out.
    selectionBar: { backgroundColor: colors.accent, flexDirection: 'row', alignItems: 'center', paddingBottom: 6, paddingHorizontal: 4 },
    selectionTitle: { flex: 1, fontSize: 17, fontWeight: '800', color: colors.onAccent, paddingLeft: 6 },
    selectionAction: { minHeight: SIZE.target, justifyContent: 'center', paddingHorizontal: 14 },
    selectionActionText: { fontSize: 15, fontWeight: '800', color: colors.onAccent },
    // The writing screen: lines without a frame, the text, the buttons under it, and the button that sends in the head.
    rowLine: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: SIZE.padding, minHeight: 52, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
    rowLabel: { width: 60, fontSize: 14, fontWeight: '600', color: colors.muted, marginTop: 17 },
    rowText: { fontSize: 16, color: colors.text, paddingVertical: 12 },
    rowInput: { fontSize: 16, color: colors.text, minHeight: 48, paddingVertical: 8 },
    rowMore: { minHeight: 44, justifyContent: 'center', paddingLeft: 8, marginTop: 4 },
    rowMoreText: { fontSize: 13, fontWeight: '700', color: colors.accent },
    composeBody: { fontSize: 16, lineHeight: 24, color: colors.text, paddingHorizontal: SIZE.padding, paddingVertical: 14, minHeight: 260 },
    toolbar: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 8, paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, backgroundColor: colors.surface },
    toolbarNote: { flex: 1, textAlign: 'right', fontSize: 12, color: colors.muted, paddingRight: 8 },
    sendPill: { minHeight: SIZE.target, paddingHorizontal: 16, borderRadius: 24, backgroundColor: colors.accent, flexDirection: 'row', alignItems: 'center', gap: 8 },
    sendPillText: { fontSize: 15, fontWeight: '800', color: colors.onAccent },
    screenHeadTitle: { fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
    // The buttons of the formatting: one row of pictures in a strip of its own, and the line for the address of a link under it.
    formatStrip: { backgroundColor: colors.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
    formatRow: { alignItems: 'center', gap: 2, paddingHorizontal: 10, paddingVertical: 6 },
    formatButton: { width: 44, height: 44, borderRadius: SIZE.radius, alignItems: 'center', justifyContent: 'center' },
    formatButtonActive: { backgroundColor: colors.accentSoft },
    formatGap: { width: 1, height: 24, marginHorizontal: 6, backgroundColor: colors.border },
    linkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: SIZE.padding, paddingBottom: 10 },
    linkInput: { flex: 1, minHeight: 44, fontSize: 15, color: colors.text, borderRadius: SIZE.radius, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: colors.background },
    linkAdd: { minHeight: 44, paddingHorizontal: 16, borderRadius: SIZE.radius, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
    linkAddText: { fontSize: 14, fontWeight: '800', color: colors.onAccent },
    // A file that is attached: a tile with its picture, the name and the size, and the way to take it off.
    // The attachments of an open message: one box, a row to a file, and the findings about a file under its row.
    attachBox: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: SIZE.card, marginTop: 6, overflow: 'hidden' },
    attachBoxItem: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', paddingLeft: 12, paddingRight: 4, paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
    attachBoxRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
    findingLine: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 2 },
    findingText: { flex: 1, fontSize: 13, lineHeight: 18, color: colors.danger },
    attachFindings: { flexBasis: '100%', paddingBottom: 6, paddingRight: 8 },
    attachRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: SIZE.padding, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
    attachTile: { width: 40, height: 40, borderRadius: SIZE.avatar, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
    attachName: { fontSize: 15, fontWeight: '600', color: colors.text },
    attachMeta: { fontSize: 13, color: colors.muted, marginTop: 1 },
    // The sheet for the protection: a margin round everything in it, and a box for each address that has no key.
    // What is in a sheet and is not a row (a title, a note) is held in from the edge as far as the rows are.
    sheetMargin: { paddingHorizontal: 16 },
    protectSheet: { paddingHorizontal: 16, paddingTop: 12, gap: 4 },
    keyBox: { borderRadius: SIZE.card, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 8, marginTop: 12 },
    pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
    // A choice of a few as one bar, a choice of colours as tiles, and a choice of many as lines with a tick.
    segmented: { flexDirection: 'row', backgroundColor: colors.sunken, borderRadius: SIZE.radius + 3, padding: 3, gap: 2, marginTop: 6, marginBottom: SIZE.gap },
    segment: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, minHeight: 40, borderRadius: SIZE.radius, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, paddingVertical: 4 },
    segmentChosen: { backgroundColor: colors.accentSoft, borderWidth: 1, borderColor: colors.accent },
    segmentText: { fontSize: 14, color: colors.text, textAlign: 'center' },
    segmentTextChosen: { color: colors.accent, fontWeight: '700' },
    colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6, marginBottom: SIZE.gap },
    colorTile: { flexBasis: '31%', flexGrow: 1, minHeight: 64, borderRadius: SIZE.card, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8 },
    colorTileChosen: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
    colorSwatch: { width: 22, height: 22, borderRadius: 8 },
    optionRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
    optionCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: SIZE.card, paddingHorizontal: 14, marginTop: 6, marginBottom: SIZE.gap },
    optionHint: { fontSize: 14, color: colors.muted },
    optionTick: { width: 22, alignItems: 'flex-end' },
    optionText: { flex: 1, fontSize: 16, color: colors.text },
    optionTextChosen: { color: colors.accent, fontWeight: '700' },
    resultsLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    offlineLine: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16 },
    heroMark: { width: 52, height: 52, borderRadius: SIZE.card, alignItems: 'center', justifyContent: 'center' },
    heroTitle: { fontSize: 23, fontWeight: '800', letterSpacing: -0.4 },
    heroSub: { fontSize: 13, fontWeight: '500' },
    pageBleed: { flex: 1, backgroundColor: colors.background },
    bleedPad: { paddingHorizontal: SIZE.padding },
    centerContent: { justifyContent: 'center', alignItems: 'center' },
    form: { gap: 12, paddingBottom: SIZE.padding },
    row: { flexDirection: 'row', gap: SIZE.gap },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: SIZE.gap, marginVertical: SIZE.gap },

    // The top of a screen: the way back, and what the screen is.
    back: { minHeight: SIZE.target, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    backText: { color: colors.accent, fontSize: 16, fontWeight: '500' },
    title: { fontSize: 24, fontWeight: '700', color: colors.text, marginBottom: 8 },
    subtitle: { fontSize: 14, color: colors.muted, marginBottom: 8 },

    hint: { color: colors.muted, fontSize: 14, lineHeight: 20, marginBottom: SIZE.gap },
    // What went wrong, in a block of its own so that it is not taken for part of the list.
    error: {
      color: colors.danger,
      backgroundColor: colors.dangerSoft,
      borderRadius: SIZE.radius,
      padding: 12,
      marginVertical: SIZE.gap,
      fontSize: 14,
      lineHeight: 20
    },
    // What is going on behind the screen: no connection, what waits for one.
    status: { backgroundColor: colors.accentSoft, borderRadius: SIZE.radius, paddingVertical: 8, paddingHorizontal: 12, marginBottom: SIZE.gap },
    statusText: { color: colors.accent, fontSize: 13, lineHeight: 18 },
    statusProblem: { color: colors.danger, fontSize: 14, marginTop: 4 },
    pending: { fontSize: 13, color: colors.accent, marginTop: 2 },

    input: field,
    inputFocused: { borderColor: colors.accent },
    // A choice that takes one line and opens as a list: what is chosen, and a small caption above it.
    dropdownBox: { flex: 1, minWidth: 140 },
    dropdownCaption: { fontSize: 12, color: colors.muted, marginBottom: 4 },
    dropdown: {
      minHeight: SIZE.target,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      paddingHorizontal: 12,
      borderRadius: SIZE.radius,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface
    },
    dropdownText: { flexShrink: 1, fontSize: 16, color: colors.text },
    dropdownPlaceholder: { flexShrink: 1, fontSize: 16, color: colors.muted },
    // Things that sit beside each other on a line, and a small action on a line of its own.
    fieldRow: { flexDirection: 'row', gap: SIZE.gap, alignItems: 'flex-end' },
    smallAction: { minHeight: 40, justifyContent: 'center', alignSelf: 'flex-start' },
    smallActionText: { fontSize: 14, fontWeight: '500', color: colors.accent },
    smallActionDanger: { fontSize: 14, fontWeight: '500', color: colors.danger },
    // A card of rows that are tapped, as the settings of a system are: a line each, with a thin line between.
    menuCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: SIZE.card, marginTop: 4, overflow: 'hidden' },
    menuRow: { minHeight: SIZE.target, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
    menuRowLast: { borderBottomWidth: 0 },
    menuText: { flex: 1, fontSize: 16, color: colors.text },
    menuTextDanger: { flex: 1, fontSize: 16, color: colors.danger },
    // A row of the overview of the settings: its name, a line under it that says what is on it, and the sign that it opens.
    menuTexts: { flex: 1, paddingVertical: 10, gap: 2 },
    menuTitle: { fontSize: 16, color: colors.text },
    menuSummary: { fontSize: 13, color: colors.muted },
    menuChevron: { fontSize: 22, color: colors.muted },
    // The daily list: a row per task with a round tick, and the points of its checklist under it, indented.
    taskRow: { paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, gap: 6 },
    taskLine: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    taskTitle: { fontSize: 16, color: colors.text },
    taskDone: { color: colors.muted, textDecorationLine: 'line-through' },
    taskMore: { padding: 4 },
    taskPoint: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 38 },
    taskPointText: { flex: 1, fontSize: 15, color: colors.text },
    tick: { borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
    tickOn: { backgroundColor: colors.accent, borderColor: colors.accent },
    // A rule's condition or action: its own small card.
    ruleBlock: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: SIZE.radius, padding: 12, gap: SIZE.gap, marginTop: SIZE.gap },
    multiline: { minHeight: 200 },

    button: { ...button, backgroundColor: colors.accent, borderColor: colors.accent, marginTop: SIZE.gap },
    buttonSecondary: { ...button, backgroundColor: colors.surface, borderColor: colors.border, marginTop: SIZE.gap },
    buttonDanger: { ...button, backgroundColor: colors.surface, borderColor: colors.danger, marginTop: SIZE.gap },
    buttonDisabled: { opacity: 0.4 },
    buttonText: { color: colors.onAccent, fontSize: 16, fontWeight: '600' },
    buttonTextSecondary: { color: colors.text, fontSize: 16, fontWeight: '600' },
    buttonTextDanger: { color: colors.danger, fontSize: 16, fontWeight: '600' },

    // What is chosen out of several, and a small thing to do.
    chip: {
      minHeight: 40,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      borderRadius: SIZE.radius,
      paddingHorizontal: 16,
      justifyContent: 'center'
    },
    chipActive: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
    chipText: { color: colors.text, fontSize: 15 },
    chipTextActive: { color: colors.accent, fontSize: 15, fontWeight: '600' },

    // A line of a list.
    item: {
      minHeight: SIZE.target,
      paddingVertical: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border
    },
    itemTitle: { fontSize: 16, color: colors.text },
    // A line that leads somewhere: the colour of an account, the name, a count and an arrow.
    listRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    dot: { width: 10, height: 10, borderRadius: 5 },
    expander: { width: 28, height: 32, alignItems: 'center', justifyContent: 'center' },
    rowIcon: { width: 24, alignItems: 'center' },
    count: {
      minWidth: 24,
      textAlign: 'center',
      overflow: 'hidden',
      fontSize: 12,
      fontWeight: '700',
      color: colors.accent,
      backgroundColor: colors.accentSoft,
      borderRadius: 999,
      paddingHorizontal: 8,
      paddingVertical: 2
    },
    // A message in a list: the picture of who wrote it, and what they wrote.
    messageRow: { flexDirection: 'row', gap: 10 },
    mailRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
    mailRowBleed: { paddingHorizontal: SIZE.padding },
    mailMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    dateUnread: { fontSize: 12, fontWeight: '700', color: colors.accent },
    unreadDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent, marginTop: 8 },
    avatarPress: { marginTop: 2, minWidth: 40, minHeight: 40 },
    // The parts of time a list is divided into, each of which folds.
    groupHeading: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: SIZE.padding, paddingTop: 6 },
    groupLabel: { flex: 1, fontSize: 13, fontWeight: '800', letterSpacing: 0.4, color: colors.muted, textTransform: 'uppercase' },
    groupCount: { fontSize: 13, color: colors.muted },
    // The tabs of the lists of one kind of folder of all accounts: a picture each, and the name of the one that is open.
    roleTabs: { flexDirection: 'row', paddingHorizontal: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, backgroundColor: colors.background },
    roleTab: { flex: 1, minHeight: SIZE.target, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderBottomWidth: 3, borderBottomColor: 'transparent' },
    roleTabOn: { flex: 2.6, borderBottomColor: colors.accent },
    roleTabText: { fontSize: 14, fontWeight: '800', color: colors.text },
    countOn: { fontSize: 12, fontWeight: '700', color: colors.onAccent, backgroundColor: colors.accent, borderRadius: 999, minWidth: 20, textAlign: 'center', overflow: 'hidden', paddingHorizontal: 6 },
    // The bar of actions at the bottom: it floats, and each place is a picture over a word.
    actionBarFloat: {
      position: 'absolute',
      left: 12,
      right: 12,
      bottom: 12,
      flexDirection: 'row',
      paddingVertical: 6,
      paddingHorizontal: 4,
      borderRadius: 24,
      backgroundColor: colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      elevation: 8,
      shadowColor: colors.accent,
      shadowOpacity: 0.22,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 6 }
    },
    slot: { flex: 1, minWidth: SIZE.target, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: SIZE.radius },
    slotIcon: { width: 56, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    slotIconPrimary: { backgroundColor: colors.accent },
    slotIconOn: { backgroundColor: colors.accentSoft },
    slotText: { fontSize: 12, fontWeight: '600', color: colors.text, textAlign: 'center' },
    stripe: { width: 4, borderRadius: 2, alignSelf: 'stretch' },
    messageHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
    from: { fontSize: 15, color: colors.text },
    date: { fontSize: 12, color: colors.muted },
    subject: { fontSize: 15, color: colors.muted },
    // What has not been read is in the colour of the text, and the rest is muted.
    unread: { fontWeight: '700', color: colors.text },
    sender: { flex: 1, fontSize: 15, color: colors.text },
    itemMeta: { fontSize: 13, color: colors.muted, marginTop: 2 },
    link: { color: colors.accent, fontSize: 16, paddingVertical: 4 },
    spinner: { marginVertical: SIZE.gap },

    // What a message has to say for itself, above its text.
    notice: { borderRadius: SIZE.radius, borderWidth: 1, padding: 12, marginBottom: SIZE.gap },
    noticeHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    // What is only to be told is a line with a picture, and not a box: the boxes are for what has to be seen to.
    noticeInfo: { backgroundColor: 'transparent', borderColor: 'transparent', paddingHorizontal: 0, paddingVertical: 4 },
    // What is worth knowing is in the colour of a warning, as a tint with a thin edge, as on the desktop.
    noticeWarning: { backgroundColor: withAlpha(colors.warning, 0.12), borderColor: withAlpha(colors.warning, 0.5) },
    noticeGood: { backgroundColor: withAlpha(colors.success, 0.12), borderColor: 'transparent' },
    noticeDanger: { backgroundColor: colors.dangerSoft, borderColor: 'transparent' },
    noticeTitle: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text },
    noticeDetail: { fontSize: 13, lineHeight: 18, marginTop: 4, color: colors.text },
    noticeAction: { color: colors.accent, fontSize: 14, fontWeight: '600', marginTop: 8 },

    // Who a message is from.
    markRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
    senderRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: SIZE.gap },
    avatar: { width: 40, height: 40, borderRadius: SIZE.avatar, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    avatarText: { color: '#ffffff', fontSize: 18, fontWeight: '700' },
    senderName: { fontSize: 16, fontWeight: '600', color: colors.text },
    senderAddress: { fontSize: 13, color: colors.muted },

    // A question that has to be answered, and a choice of what to do.
    backdrop: { flex: 1, backgroundColor: '#00000099', justifyContent: 'center', padding: 24 },
    sheetBackdrop: { flex: 1, backgroundColor: '#00000099', justifyContent: 'flex-end' },
    dialog: { backgroundColor: colors.surface, borderRadius: SIZE.card, padding: 16, gap: 8 },
    dialogTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
    mono: { fontFamily: 'monospace', fontSize: 13, color: colors.text },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: SIZE.sheet,
      borderTopRightRadius: SIZE.sheet,
      paddingHorizontal: 8,
      paddingTop: 8,
      paddingBottom: 24
    },
    sheetItem: { minHeight: SIZE.target, justifyContent: 'center', paddingHorizontal: 16, borderRadius: SIZE.radius },
    sheetText: { fontSize: 16, color: colors.text },
    sheetTextDanger: { fontSize: 16, color: colors.danger },
    mailView: { borderRadius: SIZE.radius, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
    // The top of a list, as the desktop's window has it: the way to the sidebar, the search, and what is done to all.
    topBar: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: SIZE.gap },
    iconButton: { width: SIZE.target, height: SIZE.target, alignItems: 'center', justifyContent: 'center', borderRadius: 24 },
    searchPill: {
      flex: 1,
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 14,
      borderRadius: 999,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border
    },
    searchPillText: { flex: 1, fontSize: 15, color: colors.muted },
    // The line over a list: what it is, how many, and the filters.
    olderFooter: { paddingVertical: 16, alignItems: 'stretch', gap: 8 },
    listSubtitle: { fontSize: 13, color: colors.muted, marginTop: 4 },
    listTitleRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' },
    listTitle: { fontSize: 20, fontWeight: '700', color: colors.text },
    listCount: { fontSize: 13, color: colors.muted },
    filters: { flexDirection: 'row', gap: SIZE.gap, marginVertical: SIZE.gap, paddingRight: SIZE.padding },
    chipContent: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    // The button that writes a message, over the list, at the corner where the thumb is.
    fab: {
      position: 'absolute',
      right: 0,
      bottom: SIZE.gap,
      minHeight: 52,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 18,
      borderRadius: 16,
      backgroundColor: colors.accent,
      elevation: 6,
      shadowColor: '#000000',
      shadowOpacity: 0.25,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 3 }
    },
    fabText: { color: colors.onAccent, fontSize: 15, fontWeight: '600' },
    listBottom: { paddingBottom: 104 },
    accountTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: SIZE.gap },
    // The people suggested under an address field, as one block that belongs to the field above it.
    // The tags of a message as small marks under its subject, and the sheet that sets them.
    tagRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 4 },
    tagChip: { borderRadius: SIZE.tag, paddingHorizontal: 8, paddingVertical: 2, maxWidth: 140 },
    tagChipText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
    tagList: { maxHeight: 280 },
    tagSheetRow: { minHeight: SIZE.target, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
    tagDot: { width: 14, height: 14, borderRadius: 7 },
    tagColors: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingVertical: SIZE.gap, paddingHorizontal: 4 },
    tagColor: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: 'transparent' },
    tagColorChosen: { borderColor: colors.text },
    // A row that is swiped: the pictures that come out from under it, and the row itself, which has to cover them.
    swipeSide: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center', overflow: 'hidden', paddingHorizontal: 20 },
    // The picture and its word keep their own width, so that a box that has only begun to come out is cut and does not squeeze them.
    swipeContent: { width: 96, alignItems: 'center', gap: 2 },
    swipeSideLeft: { left: 0, alignItems: 'flex-start' },
    swipeSideRight: { right: 0, alignItems: 'flex-end' },
    swipeLabel: { color: colors.onAccent, fontSize: 12, fontWeight: '600' },
    swipeRow: { backgroundColor: colors.background },
    // The line of text under a subject in a list.
    preview: { fontSize: 14, lineHeight: 19, color: colors.muted, marginTop: 2 },
    suggestions: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: SIZE.radius,
      marginTop: -4,
      marginBottom: SIZE.gap,
      overflow: 'hidden'
    },
    suggestion: { minHeight: SIZE.target, justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 6 },
    removeRow: { minHeight: SIZE.target, flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: SIZE.padding, paddingHorizontal: 4 },
    removeText: { fontSize: 15, color: colors.danger },
    editText: { fontSize: 15, color: colors.accent },
    threadCount: { fontSize: 12, fontWeight: '600', color: colors.muted, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 6, marginRight: 8, overflow: 'hidden' },
    lockScreen: { flex: 1, justifyContent: 'center', gap: 16, padding: SIZE.padding * 2, backgroundColor: colors.background },
    lockTitle: { fontSize: 24, fontWeight: '700', color: colors.text },
    source: { fontFamily: 'monospace', fontSize: 12, color: colors.text },
    undoBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: SIZE.target, paddingHorizontal: SIZE.padding, backgroundColor: colors.sunken },
    undoText: { flex: 1, fontSize: 14, color: colors.text },
    undoAction: { fontSize: 14, fontWeight: '600', color: colors.accent },

    // The sidebar: the same rows as the desktop's, with a picture, a name, a count and what opens them.
    sidebar: { flex: 1, backgroundColor: colors.sunken },
    sidebarTitle: { fontSize: 22, fontWeight: '800', letterSpacing: -0.3, color: colors.text, paddingHorizontal: 20, paddingBottom: 4 },
    sidebarSection: { fontSize: 12, fontWeight: '700', letterSpacing: 0.6, color: colors.muted, textTransform: 'uppercase', paddingHorizontal: 20, marginTop: 16, marginBottom: 6 },
    scopeRow: { minHeight: 52, paddingLeft: 12 },
    scopeTile: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    scopeLetter: { fontSize: 15, fontWeight: '800' },
    scopeDetail: { fontSize: 12, color: colors.muted },
    sidebarRow: { minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 10, paddingRight: 12, borderRadius: SIZE.radius, marginHorizontal: 8 },
    sidebarRowChosen: { backgroundColor: colors.accentSoft },
    sidebarLabel: { flex: 1, fontSize: 15, color: colors.text },
    sidebarLabelChosen: { color: colors.accent, fontWeight: '600' },
    sidebarAccount: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, marginTop: SIZE.gap },
    sidebarAccountName: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text },
    accountSquare: { width: 10, height: 10, borderRadius: 2 },
    statusDot: { width: 8, height: 8, borderRadius: 4 },
    sidebarDivider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: SIZE.gap, marginHorizontal: 16 },

    // A list while messages are chosen, and a message that is.
    selectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    selectionCount: { fontSize: 18, fontWeight: '700', color: colors.text, flex: 1, textAlign: 'center' },
    messageRowChosen: { backgroundColor: colors.accentSoft },
    check: {
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center'
    },
    checkOn: { backgroundColor: colors.accent, borderColor: colors.accent },
    checkMark: { color: colors.onAccent, fontSize: 14, fontWeight: '700' },
    // What can be done to a message, within reach of the thumb, and in place while the message scrolls.
    actionBar: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
      paddingVertical: SIZE.gap,
      marginHorizontal: -SIZE.padding
    },
    actionBarContent: { flexDirection: 'row', gap: SIZE.gap, paddingHorizontal: SIZE.padding },
    // The pictures share the width, so that all of them are in view whatever the width of the phone is.
    actionIcons: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 4 },

    body: { fontSize: 16, lineHeight: 24, color: colors.text, paddingBottom: 24 },
    section: {
      marginTop: 18,
      marginBottom: 2,
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 0.8,
      color: colors.muted,
      textTransform: 'uppercase'
    },
    // Settings that belong together, in one block like the desktop's.
    group: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: SIZE.card,
      paddingHorizontal: 12,
      marginTop: 4
    },
    setting: {
      minHeight: SIZE.target,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12
    },
    settingLabel: { flex: 1, fontSize: 16, color: colors.text },
    // A setting that says in a line under its name what it does.
    settingText: { flex: 1, paddingVertical: 10 },
    settingSub: { fontSize: 13, lineHeight: 18, color: colors.muted, marginTop: 2 },
    // What a key is, in a block of its own: small, and in the face that tells the characters of a fingerprint apart.
    fingerprint: { fontFamily: 'monospace', fontSize: 13, lineHeight: 19, color: colors.text, marginTop: 2 },
    fieldLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 0.6, color: colors.muted, textTransform: 'uppercase', marginTop: 10 },
    keyCard: { gap: 2, paddingVertical: 12 },
    tag: { alignSelf: 'flex-start', borderRadius: SIZE.tag, paddingHorizontal: 10, paddingVertical: 3, backgroundColor: colors.accentSoft, marginTop: 6 },
    tagText: { fontSize: 12, fontWeight: '600', color: colors.accent },
    tagDanger: { alignSelf: 'flex-start', borderRadius: SIZE.tag, paddingHorizontal: 10, paddingVertical: 3, backgroundColor: colors.dangerSoft, marginTop: 6 },
    tagDangerText: { fontSize: 12, fontWeight: '600', color: colors.danger },
    tagWarning: { alignSelf: 'flex-start', borderRadius: SIZE.tag, paddingHorizontal: 10, paddingVertical: 3, backgroundColor: withAlpha(colors.warning, 0.12), marginTop: 6 },
    tagWarningText: { fontSize: 12, fontWeight: '600', color: colors.warning },
    timeInput: { width: 90, textAlign: 'center', minHeight: 40, paddingVertical: 6 },
    attachments: { marginTop: SIZE.gap, marginBottom: 24 },
    attachment: {
      paddingVertical: SIZE.gap,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
      gap: 4
    }
  })
}

export type Styles = ReturnType<typeof createStyles>

const cache = new Map<string, Styles>()

/** The styles of a theme at a scale, made once: a theme is a constant, and a style sheet is not made on every render. */
export function stylesFor(theme: Theme, factor: number = 1, density: Density = 'cozy'): Styles {
  const key = `${theme.scheme}:${theme.style}:${factor}:${density}`
  let styles = cache.get(key)
  if (!styles) {
    styles = densified(scaled(fonted(createStyles(theme)), factor), density) as Styles
    cache.set(key, styles)
  }
  return styles
}
