export const BANK_DIRECTORY = [
  { name: 'State Bank of India (SBI)', helpline: '1800 1234 / 1800 2100', portal: 'https://bank.sbi/', blockSms: 'BLOCK <Account No> to 567676' },
  { name: 'HDFC Bank', helpline: '1800 1600 / 1800 2600', portal: 'https://www.hdfcbank.com/', blockSms: 'Call helpline or netbanking lock' },
  { name: 'ICICI Bank', helpline: '1800 1080', portal: 'https://www.icicibank.com/', blockSms: 'IBLOCK <Last 4 digits> to 9215676766' },
  { name: 'Axis Bank', helpline: '1860 419 5555 / 1860 500 5555', portal: 'https://www.axisbank.com/', blockSms: 'BLOCK <Account No> to 5676782' },
  { name: 'Punjab National Bank (PNB)', helpline: '1800 180 2222 / 1800 103 2222', portal: 'https://www.pnbindia.in/', blockSms: 'HOT <Card No> to 5607040' },
  { name: 'Bank of Baroda (BoB)', helpline: '1800 5700 / 1800 5000', portal: 'https://www.bankofbaroda.in/', blockSms: 'BLOCK <Last 4 digits> to 8422009988' },
  { name: 'Kotak Mahindra Bank', helpline: '1860 266 2666', portal: 'https://www.kotak.com/', blockSms: 'Call helpline immediately' }
]

export class RecoverySupportAgent {
  constructor() {
    this.name = 'Recovery Support Agent'
  }

  // Generate Complaint Draft for Cybercrime Portal (1930) and Bank
  generateComplaintDraft(incidentData) {
    const {
      victimName = '[Your Full Name]',
      contactPhone = '[Your Phone Number]',
      bankName = '[Your Bank Name]',
      accountNumber = '[Your Account / Card Number]',
      incidentDate = new Date().toLocaleDateString('en-IN'),
      incidentTime = 'Approximately [Time e.g., 2:30 PM]',
      stolenAmount = '[Amount in ₹]',
      utrOrRrnNumber = '[UTR / UPI Transaction ID / Reference Number]',
      suspectDetails = '[Suspect Mobile Number / UPI Handle / Website / App Name]',
      incidentType = 'Unauthorized Transaction / Phishing / Fraudulent Request',
      description = ''
    } = incidentData

    const draftText = `To,
The Station House Officer / Cyber Crime Reporting Cell,
National Cyber Crime Reporting Portal (cybercrime.gov.in) &
The Branch Manager, ${bankName}

Subject: Urgent Complaint Regarding Cyber Financial Fraud of ₹${stolenAmount} on ${incidentDate}

Respected Sir/Madam,

I, ${victimName}, residing at [Your Residential Address], holding bank account / debit card number ${accountNumber} with ${bankName}, wish to report an incident of unauthorized cyber financial fraud.

Incident Details:
1. Date and Time of Incident: ${incidentDate} at ${incidentTime}
2. Total Defrauded Amount: ₹${stolenAmount}
3. Bank / Payment Channel: ${bankName}
4. Transaction Reference ID (UTR / RRN / UPI ID): ${utrOrRrnNumber}
5. Suspect Details (Phone, VPA, Account or App): ${suspectDetails}
6. Nature of Fraud: ${incidentType}

Brief Description of Incident:
${description || 'I was contacted by an unknown individual / received a communication impersonating an official authority. Without my deliberate authorization / through fraudulent inducement, the aforementioned amount was debited from my account.'}

Immediate Steps Already Undertaken:
- I have notified my bank helpline and requested an emergency hotlisting/freeze of the affected account/card/UPI channel.
- I have preserved all transaction SMS receipts, screenshots of conversation, and call history as evidence.

Prayer:
In accordance with the Reserve Bank of India (RBI) circular on Limiting Customer Liability in Unauthorized Electronic Transactions (RBI/2017-18/15) and standard operating procedures of the Indian Cybercrime Coordination Centre (I4C), I request you to:
1. Register this cybercrime complaint under CFCFRMS and place an immediate lien on the suspect account to freeze the stolen funds.
2. Provide an official acknowledgment number for my bank grievance escalation.
3. Investigate the matter and take appropriate legal action.

Enclosed:
1. Copy of bank statement highlighting unauthorized debits.
2. Screenshots of message, call log, and payment transaction receipts.
3. Identity proof copy (Aadhaar / Voter ID).

Yours sincerely,

${victimName}
Phone: ${contactPhone}
Date: ${incidentDate}`

    return {
      draftText,
      guidance: [
        'Copy this text into the National Cyber Crime Reporting Portal (cybercrime.gov.in) complaint form.',
        'Submit a signed copy of this letter to your home branch within 3 working days to establish Zero / Limited Customer Liability under RBI guidelines.',
        'Always obtain an official physical or digital acknowledgement stamp / receipt number from the bank manager.'
      ],
      caution: 'Submitting a complaint does not guarantee that money will be recovered. Beware of private recovery agents claiming guaranteed refund for a fee; such recovery services are fraudulent.'
    }
  }

  getBankDirectory() {
    return BANK_DIRECTORY
  }
}

export const recoveryAgent = new RecoverySupportAgent()
