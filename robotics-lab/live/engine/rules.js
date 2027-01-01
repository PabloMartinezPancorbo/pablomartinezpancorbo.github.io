// Made by tools/make_rules.py from roblab/criteria.py, which also says what each number means. Change them there.
export const CRITERIA_VERSION = "2"
export const RULES = {
  "balance-strict": {"max_drift": 0.1, "max_tilt": 15.0, "planted": 0.98, "back_within": 0.001, "back_speed": 0.05, "back_time": 2.0},
  "balance": {"max_drift": 0.5, "calm_speed": 0.1, "calm_tilt": 10.0, "back_time": 2.0},
  "walk": {"speed_error": 0.25, "turn_error": 0.35, "warmup": 2.0},
  "hold": {"peak_error": 0.5, "end_error": 0.1},
  "stages": {"speed_error": 0.25, "turn_error": 0.35, "settle": 1.5, "calm_speed": 0.1, "calm_tilt": 10.0},
  "recover": {"height": 0.85, "end": 2.0, "speed_error": 0.25, "turn_error": 0.35, "calm_speed": 0.15, "calm_tilt": 12.0},
  "getup": {"height": 0.85, "tilt": 15.0, "stay": 1.0},
  "moves": {"height": 0.85, "tilt": 15.0, "calm_speed": 0.25, "rest": 1.0},
  "ladder": {"share": 0.8, "run": 0.7, "air": 0.02},
  "postures": {"speed_error": 0.25, "turn_error": 0.35, "calm_speed": 0.15, "height": 0.85, "tilt": 15.0, "roll": 45.0},
  "crawl": {"speed_error": 0.25, "turn_error": 0.35, "warmup": 2.0, "roll": 45.0, "belly": 0.02}
}
export const FALL_TILT = 45.0
export const FALL_HEIGHT = 0.45
export const NEAR_FOOT = 0.06
export const STANDING_TILT = 20.0
export const CALM_FOR = 0.5
export const HAND_RULES = {
  "hold": {"max_slip": 0.03},
  "track": {"max_distance": 0.055, "max_tilt": 65.0}
}
export const LET_GO = 1.0
