// colors and antd theme for the retro cassette look, shared by the page and the components

// colors from the mockup
export const colors = {
  bg: '#E2D6C8',       // tan page background
  panel: '#F0EAE0',    // cream cards
  active: '#DDD3C3',   // selected row in the sidebar
  line: '#D8CFC2',     // divider lines
  red: '#D3313A',      // accent
  redSoft: '#E6BCB6',  // row of the song that's playing
  ink: '#141414',      // headings
  text: '#5B534B',     // normal text
  muted: '#A39A90',    // durations, labels
}

// the typewriter font is loaded in layout.js and put in this css variable
export const retroFont = 'var(--font-retro), ui-monospace, monospace'

// antd theme so the Buttons, Inputs, Dropdown, Popconfirm and Modal match the mockup
// used by <ConfigProvider theme={retroTheme}> in page.js
export const retroTheme = {
  token: {
    colorPrimary: colors.red,
    colorError: colors.red,
    colorText: colors.text,
    colorBgContainer: colors.panel,
    colorBgElevated: colors.panel,
    colorBorder: colors.line,
    borderRadius: 0,
    fontFamily: retroFont,
  },
  components: {
    Button: { defaultShadow: '0 2px 0 rgba(0,0,0,0.12)', primaryShadow: '0 2px 0 rgba(0,0,0,0.12)' },
  },
}