
import "dotenv/config";

import {
  SNSClient,
  PublishCommand,
} from "@aws-sdk/client-sns";

// ========================================
// AWS SNS CONFIGURATION
// ========================================

const REGION = process.env.AWS_REGION || "us-east-1";

const TOPIC_ARN = process.env.SNS_TOPIC_ARN;

const sns = new SNSClient({
  region: REGION,
});

// ========================================
// SEND SNS NOTIFICATION
// ========================================

export const sendNotification = async (
  subject,
  message
) => {
  if (!TOPIC_ARN) {
    throw new Error(
      "SNS_TOPIC_ARN is not configured."
    );
  }

  if (!message) {
    throw new Error(
      "Notification message is required."
    );
  }

  try {
    const command = new PublishCommand({
      TopicArn: TOPIC_ARN,

      Subject: String(
        subject || "PeopleDesk Notification"
      )
        .replace(/[\r\n]/g, " ")
        .slice(0, 99),

      Message: String(message),
    });

    const response = await sns.send(command);

    console.log(
      "SNS notification sent successfully:",
      response.MessageId
    );

    return response;

  } catch (error) {
    console.error(
      "Amazon SNS notification failed:",
      error.message
    );

    throw error;
  }
};

console.log("Amazon SNS configuration loaded");

export default sns;

