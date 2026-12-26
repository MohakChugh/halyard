// Every number that shapes how the game feels. Metres, seconds, metres per second.
export const T = {
  gravity: 23, fallCap: 58, diveCap: 78, diveGravity: 1.75,
  // swinging
  ropeMin: 13, ropeMax: 105, anchorRise: 24, anchorRisePerSpeed: .62, anchorRiseMax: 50,
  attachKeep: .93,        // share of speed kept when a line snaps taut
  pump: 9.5,              // push along the arc
  pumpDown: 6,            // extra push on the way down
  swingCap: 41,           // soft speed limit while swinging
  steer: 1.35,            // how fast the arc bends toward the stick (radians per second)
  clearance: 3.4,         // lowest the arc may dip above the street
  reel: 17,               // fastest the line shortens
  sideKeep: .22,          // how much of the anchor's sideways offset bends the arc
  wallSpace: 7.5, wallPush: 3.2, // sideways nudge away from walls
  autoRelease: 47,        // degrees past vertical where a held swing lets go by itself
  releaseUp: 3.2, releaseUpPerfect: 4.2, releaseForward: 1.5, releaseForwardPerfect: 4.5, perfectFrom: 18, perfectTo: 52,
  leapUp: 8.5, leapForward: 5,
  // free flight
  airSteer: 2.1, airAccel: 15, airSpeed: 19, airDrag: .012,
  // line-zip (dash)
  zipSpeed: 30, zipTime: .30, zipCharges: 2, zipRecharge: 2.4,
  // point launch
  pointRange: 95, pointSpeed: 50, launchSpeed: 33, launchUp: 15, launchWindow: .32,
  help: 60, helpTouch: 80, // how close a goal has to be before one press takes the hero there: on a computer, and for thumbs
  // sail
  sailMin: 15, sailMax: 40, sailLift: 1, sailSink: 1.9,
  // ground
  walk: 2.0, run: 7.4, sprint: 13.6, accel: 46, brake: 38, turn: 11, step: .55, jump: 9.2, sprintJump: 13.5, chargeJump: 24, chargeTime: .65, coyote: .12, roll: 13,
  // walls
  wallRun: 14.5, wallCrawl: 4.6, wallAccel: 40, wallJumpUp: 9.5, wallJumpOut: 9,
};
