
export async function getEC2PublicIP() {
  const metadataURL = "http://169.254.169.254";

  try {
    // Generate IMDSv2 token

    const tokenResponse = await fetch(
      `${metadataURL}/latest/api/token`,
      {
        method: "PUT",

        headers: {
          "X-aws-ec2-metadata-token-ttl-seconds":
            "21600",
        },

        signal: AbortSignal.timeout(3000),
      }
    );

    if (!tokenResponse.ok) {
      throw new Error("Unable to generate EC2 token");
    }

    const token = await tokenResponse.text();

    // Get current EC2 public IPv4 address

    const ipResponse = await fetch(
      `${metadataURL}/latest/meta-data/public-ipv4`,
      {
        headers: {
          "X-aws-ec2-metadata-token": token,
        },

        signal: AbortSignal.timeout(3000),
      }
    );

    if (!ipResponse.ok) {
      throw new Error("Public IP is unavailable");
    }

    const publicIP = (
      await ipResponse.text()
    ).trim();

    const parts = publicIP.split(".");

    if (
      parts.length !== 4 ||
      !parts.every(
        (part) =>
          /^\d{1,3}$/.test(part) &&
          Number(part) <= 255
      )
    ) {
      throw new Error("Invalid public IPv4 address");
    }

    console.log(
      "Current EC2 Public IP:",
      publicIP
    );

    return publicIP;

  } catch (error) {
    console.warn(
      "EC2 public IP detection:",
      error.message
    );

    return null;
  }
}
