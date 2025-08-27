import sendSMS from "./sms.js";

let users = {}; // In-memory storage

export default function ussdHandler(req, res) {
  const { sessionId, serviceCode, phoneNumber, text } = req.body;
  let response = "";

  const inputs = text.split("*");
  const step = inputs.length;

  if (text === "") {
    response = `CON Welcome to InsureLite!
    You will be charged ₦50 to use these services.

1. Register
2. Buy Insurance
3. Check Policy Status
4. File a Claim
5. Track Claim Progress
6. Contact Support`;
  } else {
    const choice = inputs[0];

    switch (choice) {
      case "1": // Register
        if (step === 1) {
          response = "CON Enter your Full Name:";
        } else if (step === 2) {
          users[phoneNumber] = { name: inputs[1] };
          response = "CON Enter your Date of Birth (DDMMYYYY):";
        } else if (step === 3) {
          users[phoneNumber].dob = inputs[2];
          response = "CON Select Gender:\n1. Male\n2. Female";
        } else if (step === 4) {
          const genderChoice = inputs[3];
          users[phoneNumber].gender = genderChoice === "1" ? "Male" : "Female";
          response = "CON Enter your Phone Number:";
        } else if (step === 5) {
          users[phoneNumber].phone = inputs[4];
          response = "CON Enter your Residential Address:";
        } else if (step === 6) {
          users[phoneNumber].address = inputs[5];
          response = "CON Enter your National ID Number:";
        } else if (step === 7) {
          users[phoneNumber].nationalId = inputs[6];

          // Generate a unique Policy ID
          const policyId = "POL" + Math.floor(Math.random() * 1000000);
          users[phoneNumber].policyId = policyId;

          // Show confirmation summary
          response =
            "CON Confirm your details:\n" +
            `Name: ${users[phoneNumber].name}\n` +
            `DOB: ${users[phoneNumber].dob}\n` +
            `Gender: ${users[phoneNumber].gender}\n` +
            `Phone: ${users[phoneNumber].phone}\n` +
            `Address: ${users[phoneNumber].address}\n` +
            `National ID: ${users[phoneNumber].nationalId}\n` +
            "1. Confirm\n2. Edit";
        } else if (step === 8) {
          const confirmChoice = inputs[7];
          if (confirmChoice === "1") {
            response =
              "END Registration successful! You can now purchase an insurance plan from the main menu.";

            // Send SMS with Policy ID
            sendSMS({
              phoneNumber,
              message: `Welcome ${users[phoneNumber].name} to QuickCover Insurance! Your account has been successfully registered. You can now purchase insurance plans, file claims, and track your policies via our USSD service.`,
            });
          } else {
            response =
              "END Registration cancelled. Please dial *123# to restart.";
            delete users[phoneNumber];
          }
        }
        break;

      // BUY INSURANCE
      case "2":
        if (step === 1) {
          response = `CON Select Insurance Type:
1. Health Insurance
2. Vehicle Insurance
3. Property Insurance
4. Life Insurance`;
        } else if (step === 2) {
          const planChoice = inputs[1];
          let planName = "";
          let nextStepPrompt = "";

          switch (planChoice) {
            case "1":
              planName = "Health Insurance";
              nextStepPrompt =
                "CON Enter Medical Conditions (if none, type 'None'):";
              break;
            case "2":
              planName = "Vehicle Insurance";
              nextStepPrompt = "CON Enter Vehicle Registration Number:";
              break;
            case "3":
              planName = "Property Insurance";
              nextStepPrompt = "CON Enter Property Address:";
              break;
            case "4":
              planName = "Life Insurance";
              nextStepPrompt = "CON Enter Beneficiary Name:";
              break;
            default:
              response = "END Invalid choice. Please try again.";
              return res.send(response);
          }

          // Save selected plan temporarily
          if (!users[phoneNumber].buying) users[phoneNumber].buying = {};
          users[phoneNumber].buying.plan = planName;

          response = nextStepPrompt;
        } else {
          const buying = users[phoneNumber].buying;
          const plan = buying.plan;

          // Handle detailed info for each insurance type
          if (plan === "Health Insurance") {
            if (step === 3) {
              buying.medicalConditions = inputs[2];
              response = "CON Select Coverage:\n1. Individual\n2. Family";
            } else if (step === 4) {
              buying.coverage = inputs[3] === "1" ? "Individual" : "Family";
              response =
                "CON Select Hospital Preference:\n1. General Hospital\n2. Private Clinic";
            } else if (step === 5) {
              buying.hospital =
                inputs[4] === "1" ? "General Hospital" : "Private Clinic";
              response = "CON Enter your preferred payment account number:";
            } else if (step === 6) {
              buying.accountNumber = inputs[5]; // store the user’s account number
              response = `CON Confirm Health Insurance Registration?
Coverage: ${buying.coverage}
Hospital: ${buying.hospital}
Account: ${buying.accountNumber}

1. Confirm
2. Cancel`;
            } else if (step === 6) {
              if (inputs[5] === "1") {
                const policyId = `POL${Math.floor(
                  100000 + Math.random() * 900000
                )}`;
                if (!users[phoneNumber].policies)
                  users[phoneNumber].policies = [];
                users[phoneNumber].policies.push({ plan, policyId });

                sendSMS({
                  phoneNumber,
                  message: `You are now covered under ${plan}. 
Policy ID: ${policyId}. 
Coverage: ${buying.coverage}, Hospital: ${buying.hospital}. 

Dear ${buying.fullName}, your Health Insurance premium is ₦${buying.premium}. 
Please pay from your registered account (${buying.bankName} ${buying.accountNumber}) to: ${buying.paymentBank} ${buying.paymentAccount} (${companyName}). 

Keep this Policy ID safe.`,
                });

                response = `END Health Insurance purchased successfully! SMS confirmation sent.`;
              } else {
                response = "END Registration cancelled.";
              }
            }
          } else if (plan === "Vehicle Insurance") {
            if (step === 3) buying.vehicleReg = inputs[2];
            else if (step === 4) buying.makeModel = inputs[3];
            else if (step === 5) buying.engineNumber = inputs[4];
            else if (step === 6) buying.chassisNumber = inputs[5];
            else if (step === 7) {
              response =
                "CON Select Insurance Plan:\n1. Third-Party Only\n2. Comprehensive";
            } else if (step === 8) {
              buying.planType =
                inputs[7] === "1" ? "Third-Party Only" : "Comprehensive";
              response =
                "CON Confirm Vehicle Insurance Registration?\n1. Confirm\n2. Cancel";
            } else if (step === 9) {
              if (inputs[8] === "1") {
                const policyId = `POL${Math.floor(
                  100000 + Math.random() * 900000
                )}`;
                if (!users[phoneNumber].policies)
                  users[phoneNumber].policies = [];
                users[phoneNumber].policies.push({ plan, policyId });

                sendSMS({
                  phoneNumber,
                  message: `✅ Vehicle Insurance purchased! Policy ID: ${policyId}. Vehicle: ${buying.makeModel}, Plan: ${buying.planType}.`,
                });

                response =
                  "END Vehicle Insurance purchased successfully! SMS confirmation sent.";
              } else response = "END Registration cancelled.";
            }
          } else if (plan === "Property Insurance") {
            if (step === 3) buying.address = inputs[2];
            else if (step === 4)
              buying.planType = inputs[3]; // e.g., Basic/Comprehensive
            else if (step === 5) {
              response =
                "CON Confirm Property Insurance Registration?\n1. Confirm\n2. Cancel";
            } else if (step === 6) {
              if (inputs[5] === "1") {
                const policyId = `POL${Math.floor(
                  100000 + Math.random() * 900000
                )}`;
                if (!users[phoneNumber].policies)
                  users[phoneNumber].policies = [];
                users[phoneNumber].policies.push({ plan, policyId });

                sendSMS({
                  phoneNumber,
                  message: `✅ Property Insurance purchased! Policy ID: ${policyId}. Address: ${buying.address}.`,
                });

                response =
                  "END Property Insurance purchased successfully! SMS confirmation sent.";
              } else response = "END Registration cancelled.";
            }
          } else if (plan === "Life Insurance") {
            if (step === 3) buying.beneficiary = inputs[2];
            else if (step === 4) {
              response =
                "CON Confirm Life Insurance Registration?\n1. Confirm\n2. Cancel";
            } else if (step === 5) {
              if (inputs[4] === "1") {
                const policyId = `POL${Math.floor(
                  100000 + Math.random() * 900000
                )}`;
                if (!users[phoneNumber].policies)
                  users[phoneNumber].policies = [];
                users[phoneNumber].policies.push({ plan, policyId });

                sendSMS({
                  phoneNumber,
                  message: `✅ Life Insurance purchased! Policy ID: ${policyId}. Beneficiary: ${buying.beneficiary}.`,
                });

                response =
                  "END Life Insurance purchased successfully! SMS confirmation sent.";
              } else response = "END Registration cancelled.";
            }
          }
        }
        break;

      case "3": // Check Policy Status
        if (step === 1) {
          response = "CON Enter your Policy ID:";
        } else if (step === 2) {
          const policyId = inputs[1];
          response = `END Status for Policy ${policyId}: Active.`;

          sendSMS({
            phoneNumber,
            message: `Policy ${policyId} is active.`,
          });
        }
        break;

      case "4": // File a Claim
        if (step === 1) {
          response = "CON Enter your Policy ID:";
        } else if (step === 2) {
          users[phoneNumber].claimType = inputs[1];
          response = "CON Enter a brief description of your claim:";
        } else if (step === 3) {
          const description = inputs[2];
          response =
            "END Your claim has been filed. You will receive SMS updates.";

          sendSMS({
            phoneNumber,
            message: `Claim filed for Policy ${users[phoneNumber].claimType}: ${description}`,
          });
        }
        break;

      case "5": // Track Claim Progress
        if (step === 1) {
          response = "CON Enter your Claim ID:";
        } else if (step === 2) {
          const claimId = inputs[1];
          response = `END Claim ${claimId} status: Under Review`;

          sendSMS({
            phoneNumber,
            message: `Claim ${claimId} is currently under review.`,
          });
        }
        break;

      case "6": // Contact Support
        if (step === 1) {
          response = "CON Enter your message for support:";
        } else if (step === 2) {
          const msg = inputs[1];
          response =
            "END Your message has been sent to support. They will contact you via SMS.";

          sendSMS({
            phoneNumber,
            message: `Support has received your message: "${msg}".`,
          });
        }
        break;

      default:
        response = "END Invalid input. Please try again.";
        break;
    }
  }

  res.set("Content-Type", "text/plain");
  res.send(response);
}
