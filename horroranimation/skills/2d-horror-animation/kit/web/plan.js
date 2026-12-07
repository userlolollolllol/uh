export default {
  "title": "If the Lunch Lady Doesn't Serve Food, DON'T EAT",
  "set": "cafeteria",
  "durationSeconds": 180,
  "fps": 30,
  "room": { "name": "school cafeteria", "kind": "cafeteria", "x0": -4, "x1": 4, "z0": -16, "z1": 2.4, "h": 3.4 },
  "ruleObjects": [
    { "kind": "phone", "id": "student-phone", "p": [-0.35, 0.82, -1.0], "ry": 0.2, "w": 0.18 }
  ],
  "rules": [
    "If the lunch lady doesn't serve food, don't eat. You're not the one eating today.",
    "Keep this phone face-up. If the writing stops, don't look at the kitchen.",
    "When the bell rings twice, stay seated until the red light turns off.",
    "If your tray comes back full, push it under the table. Don't touch what moves.",
    "If the phone writes your name, use the dish return to get back to your table.",
    "In the kitchen, if the freezer knocks three times, do not knock back.",
    "Run outside. Don't look back until every police light is blue."
  ]
};
