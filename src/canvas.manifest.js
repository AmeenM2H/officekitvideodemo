export const manifest = {
  screens: {
    scr_cyv5mb: { name: "Landing", route: "/", position: { "x": 160, "y": 220 } },
    scr_zpotrc: { name: "Search Result", route: "/search?q=How%20to%20apply%20leave%3F", position: { "x": 1560, "y": 220 } },
    scr_2zipqh: { name: "Admin Login", route: "/admin/login", position: { "x": 160, "y": 2200 } },
    scr_1rmyeu: { name: "Manage Videos", route: "/admin/manage", position: { "x": 160, "y": 4180 } },
    scr_y5v2hx: { name: "Upload Video", route: "/admin/upload", position: { "x": 1560, "y": 4180 } },
    scr_2bx0jk: { name: "Edit Video", route: "/admin/edit/VID001", position: { "x": 2960, "y": 4180 } }
  },
  sections: {
    sec_4909s0: { name: "Public User Journey", x: 0, y: 0, width: 5720, height: 1180 },
    sec_mbmzf0: { name: "Admin Authentication", x: 0, y: 1980, width: 2920, height: 1180 },
    sec_q9x7ut: { name: "Admin Content Management", x: 0, y: 3960, width: 4320, height: 1180 },
    sec_rf8k8o: { name: "Admin AI & Mapping", x: 0, y: 5940, width: 5720, height: 1180 },
    sec_dbw1pe: { name: "Admin Analytics", x: 0, y: 7920, width: 4320, height: 1180 },
    sec_jhylw6: { name: "Admin Users & Roles", x: 0, y: 9900, width: 4320, height: 1180 }
  },
  layers: [
  { kind: "section", id: "sec_4909s0", children: [
    { kind: "screen", id: "scr_cyv5mb" },
    { kind: "screen", id: "scr_zpotrc" }]
  },
  { kind: "section", id: "sec_mbmzf0", children: [
    { kind: "screen", id: "scr_2zipqh" }]
  },
  { kind: "section", id: "sec_q9x7ut", children: [
    { kind: "screen", id: "scr_1rmyeu" },
    { kind: "screen", id: "scr_y5v2hx" },
    { kind: "screen", id: "scr_2bx0jk" }]
  },
  { kind: "section", id: "sec_rf8k8o", children: [] },
  { kind: "section", id: "sec_dbw1pe", children: [] },
  { kind: "section", id: "sec_jhylw6", children: [] }]

};