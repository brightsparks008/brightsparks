import curiousImage from "../../../assets/curious.png";
import goodJobImage from "../../../assets/good job.png";
import happyImage from "../../../assets/happy.jpg";
import sadImage from "../../../assets/sad.png";

export type MotivationState = "celebrating" | "active" | "nudge" | "resting";

export function getMotivationAsset(state: MotivationState) {
  if (state === "celebrating") {
    return goodJobImage;
  }
  if (state === "active") {
    return happyImage;
  }
  if (state === "nudge") {
    return curiousImage;
  }
  return sadImage;
}

export function getMotivationCopy(state: MotivationState, learnerName: string) {
  if (state === "celebrating") {
    return {
      title: `Your spark is bright, ${learnerName}!`,
      body: "You are showing up, finishing work, and building serious momentum."
    };
  }
  if (state === "active") {
    return {
      title: `Nice rhythm, ${learnerName}!`,
      body: "Each active day adds to your fire. Keep the streak going today."
    };
  }
  if (state === "nudge") {
    return {
      title: `Ready for one more step, ${learnerName}?`,
      body: "One activity today keeps your streak alive and keeps your fire lit."
    };
  }
  return {
    title: `Let's start your spark, ${learnerName}.`,
    body: "Do one lesson or puzzle today to light up your week."
  };
}
