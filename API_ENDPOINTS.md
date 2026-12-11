# API endpoint reference

Reviewed: 8 December 2026.

This inventory covers API calls present in this React Native project's sagas, screens, helpers, and checkout bridge. Methods are taken from the actual request helpers/call sites; purposes summarize how the client uses each route. It is a source-code inventory, not a backend API specification or live-server verification. Repeated calls are consolidated; query variants are shown where useful. `{value}` denotes a runtime value.

## Base URLs and request behavior

| Build condition | Base URL |
| --- | --- |
| `__DEV__ === true` | `https://newdev.emedevents.com` |
| `__DEV__ === false` | `https://v2api.emedevents.com` |

These values follow the executable expression in [constants.js](src/Utils/Helpers/constants.js); its inline environment comments are inconsistent with that expression. Relative endpoints below are appended to this base URL. Preserve route capitalization and spellings such as `calender` and `speclities`.

- Shared requests use `Authorization: Basic …` and, when available, the user's `eMedAuthorization` token. Some guest requests also include tracking/location headers.
- `getApi` sends GET, `postApi` sends POST, and `deleteApi` sends DELETE with a request body. A read-like name does not imply GET.
- The conference checkout helper follows the selected app API base.
- Non-USA profession loading in `AuthSaga.js` explicitly tries `https://newdev.emedevents.com/master/professionCredentials?other_country=1`, then the same route on `https://v2api.emedevents.com`. Other profession calls use the configured base.

## Application endpoints

Total: **116 method/path entries**, including query variants and one dynamic browse-route template. External services and file downloads are listed separately below.

### Authentication and account access

| Method | Endpoint | Short purpose | Source |
| --- | --- | --- | --- |
| POST | `AccessControl/fetchABAtok` | Obtain the Basic authorization token used for API requests. | [BasicAuth.js:34](src/Utils/Helpers/BasicAuth.js#L34) |
| POST | `NpiLookup/save` | Save the selected provider/NPI details. | [AuthSaga.js:1120](src/Redux/Saga/AuthSaga.js#L1120) |
| POST | `NpiLookup/search` | Find healthcare provider details using NPI lookup. | [AuthSaga.js:1043](src/Redux/Saga/AuthSaga.js#L1043) |
| POST | `User/saveUserPrimeTrial` | Activate or save a user's Prime trial. | [AuthSaga.js:1322](src/Redux/Saga/AuthSaga.js#L1322) |
| POST | `User/userPhoneExists` | Check whether a phone number already belongs to an account. | [AuthSaga.js:335](src/Redux/Saga/AuthSaga.js#L335) |
| POST | `user/directLogin` | Sign in through the direct-login flow. | [AuthSaga.js:660](src/Redux/Saga/AuthSaga.js#L660) |
| POST | `user/forgotPasswordPhone` | Start password recovery using the supplied contact details. | [AuthSaga.js:279](src/Redux/Saga/AuthSaga.js#L279) |
| POST | `user/modifyEmailorPhone` | Change the email or phone used in verification. | [AuthSaga.js:538](src/Redux/Saga/AuthSaga.js#L538) |
| POST | `user/resendOTP` | Send another verification one-time password. | [AuthSaga.js:409](src/Redux/Saga/AuthSaga.js#L409) |
| POST | `user/resetPassword` | Set a new password during account recovery. | [AuthSaga.js:308](src/Redux/Saga/AuthSaga.js#L308) |
| POST | `user/signin` | Sign in using account credentials. | [AuthSaga.js:606](src/Redux/Saga/AuthSaga.js#L606) |
| POST | `user/signinOTP` | Authenticate through the email or phone OTP flow. | [AuthSaga.js:906](src/Redux/Saga/AuthSaga.js#L906) |
| POST | `user/signup` | Create a user account. | [AuthSaga.js:212](src/Redux/Saga/AuthSaga.js#L212) |
| POST | `user/userExists` | Check whether an email already belongs to an account. | [AuthSaga.js:335](src/Redux/Saga/AuthSaga.js#L335) |
| POST | `user/verifyOTP` | Verify an email or phone one-time password. | [AuthSaga.js:363](src/Redux/Saga/AuthSaga.js#L363) |
| POST | `user/verifyRefreshToken` | Refresh an expired or expiring user access token. | [TokenManager.js:228](src/Utils/Helpers/TokenManager.js#L228) |
| POST | `user/verifyToken` | Validate a user token and retrieve its authentication result. | [AuthSaga.js:1252](src/Redux/Saga/AuthSaga.js#L1252) |

### Master data and form options

| Method | Endpoint | Short purpose | Source |
| --- | --- | --- | --- |
| GET | `master/SearchHospital?cityid={cityid}&stateid={stateid}` | Search hospitals using the selected city and state. | [ProfileSaga.js:266](src/Redux/Saga/ProfileSaga.js#L266) |
| GET | `master/certificationBoards?profession={profession}&speclities={speciality_ids}` | Load certification boards by profession and specialties. | [Dashboardsaga.js:398](src/Redux/Saga/Dashboardsaga.js#L398) |
| GET | `master/cities?state_id={state_id}` | Load cities for a state. | [AuthSaga.js:882](src/Redux/Saga/AuthSaga.js#L882) |
| GET | `master/countries` | Load countries for address and signup forms. | [AuthSaga.js:858](src/Redux/Saga/AuthSaga.js#L858) |
| GET | `master/creditTypes?profession={profession}` | Load available credit types for a profession. | [Dashboardsaga.js:245](src/Redux/Saga/Dashboardsaga.js#L245) |
| GET | `master/licensureStates?profession={profession}` | Load licensing states for a profession. | [AuthSaga.js:1094](src/Redux/Saga/AuthSaga.js#L1094) |
| GET | `master/professionCredentials` | Load professions and associated credentials. | [AuthSaga.js:758](src/Redux/Saga/AuthSaga.js#L758) |
| GET | `master/professionCredentials?other_country=1` | Load professions and credentials for the non-USA flow. | [GuestProfessionPopup.js:226](src/Screen/HomePage/GuestUserModule/components/GuestProfessionPopup.js#L226) |
| GET | `master/specialities` | Load specialties, optionally filtered by profession. | [AuthSaga.js:785](src/Redux/Saga/AuthSaga.js#L785) |
| GET | `master/specialities?profession={profession}` | Load specialties, optionally filtered by profession. | [AuthSaga.js:785](src/Redux/Saga/AuthSaga.js#L785) |
| GET | `master/states?country_id={country_id}` | Load states for a country. | [AuthSaga.js:810](src/Redux/Saga/AuthSaga.js#L810) |
| GET | `master/user_documents?category=expenses` | Load expense document categories or types. | [CMECEExpensSaga.js:40](src/Redux/Saga/CMECEExpensSaga.js#L40) |
| GET | `master/user_documents?type={type}&category=expenses` | Load expense document categories or types. | [CMECEExpensSaga.js:57](src/Redux/Saga/CMECEExpensSaga.js#L57) |

### Home, search, and course discovery

| Method | Endpoint | Short purpose | Source |
| --- | --- | --- | --- |
| POST | `BrowseByCategory/{category}` | Load browsing choices for the selected category. | [BrowseSaga.js:33](src/Redux/Saga/BrowseSaga.js#L33) |
| POST | `Conference/conferenceAction` | Apply the selected action to a conference. | [CMESaga.js:407](src/Redux/Saga/CMESaga.js#L407) |
| POST | `Conference/conferenceDetailPage` | Retrieve conference details and available registration tickets. | [WebcastSaga.js:62](src/Redux/Saga/WebcastSaga.js#L62) |
| POST | `Conference/conferenceList` | List conferences/courses using the supplied filters. | [CMESaga.js:31](src/Redux/Saga/CMESaga.js#L31) |
| POST | `GlobalSearch/headerSearch` | Search courses and other content from the header. | [WebcastSaga.js:33](src/Redux/Saga/WebcastSaga.js#L33) |
| POST | `Home/list` | Load home content and filtered course/search results. | [GuestSaga.js:37](src/Redux/Saga/GuestSaga.js#L37) |
| POST | `LandingPages/aboutus` | Load About Us page content. | [GuestSaga.js:64](src/Redux/Saga/GuestSaga.js#L64) |
| POST | `LandingPages/mandatoryLanding` | Load mandatory CME landing-page content. | [WebcastSaga.js:87](src/Redux/Saga/WebcastSaga.js#L87) |
| POST | `LandingPages/mandatoryLandingStates` | Load state-specific mandatory CME content. | [WebcastSaga.js:112](src/Redux/Saga/WebcastSaga.js#L112) |
| POST | `Master/saveProfessionSpecialityViews` | Record selected profession and specialty views. | [GuestSaga.js:121](src/Redux/Saga/GuestSaga.js#L121) |
| POST | `ProfessionLanding/professionMedicalResource` | Load medical resources for a profession. | [CreditVaultSaga.js:118](src/Redux/Saga/CreditVaultSaga.js#L118) |

### CME expenses and documents

| Method | Endpoint | Short purpose | Source |
| --- | --- | --- | --- |
| DELETE | `user/allowanceDelete` | Delete a CME expense/allowance entry. | [CMECEExpensSaga.js:113](src/Redux/Saga/CMECEExpensSaga.js#L113) |
| POST | `user/allowance` | Save a CME expense/allowance with supporting documents. | [CMECEExpensSaga.js:24](src/Redux/Saga/CMECEExpensSaga.js#L24) |
| POST | `user/allowanceList` | Retrieve CME expense/allowance entries. | [CMECEExpensSaga.js:93](src/Redux/Saga/CMECEExpensSaga.js#L93) |
| POST | `user/documentList` | Retrieve expense documents for the selected filters. | [CMECEExpensSaga.js:75](src/Redux/Saga/CMECEExpensSaga.js#L75) |

### Course learning and completion

| Method | Endpoint | Short purpose | Source |
| --- | --- | --- | --- |
| POST | `ActivityFulfillment/activityBreakup` | Retrieve the activity's section breakdown. | [CMESaga.js:231](src/Redux/Saga/CMESaga.js#L231) |
| POST | `ActivityFulfillment/activitysession` | Load or update the course activity session. | [CMESaga.js:81](src/Redux/Saga/CMESaga.js#L81) |
| POST | `ActivityFulfillment/downloadCertificate` | Request the completed course certificate. | [CMESaga.js:307](src/Redux/Saga/CMESaga.js#L307) |
| POST | `ActivityFulfillment/evaluationResult` | Submit or retrieve the evaluation result. | [CMESaga.js:282](src/Redux/Saga/CMESaga.js#L282) |
| POST | `ActivityFulfillment/introduction` | Load the activity introduction. | [CMESaga.js:181](src/Redux/Saga/CMESaga.js#L181) |
| POST | `ActivityFulfillment/nextAction` | Advance the activity workflow, including answer/progress actions. | [CMESaga.js:106](src/Redux/Saga/CMESaga.js#L106) |
| POST | `ActivityFulfillment/reviewCourse` | Load the course review/fulfillment information. | [CMESaga.js:56](src/Redux/Saga/CMESaga.js#L56) |
| POST | `ActivityFulfillment/startEvaluation` | Start the course evaluation. | [CMESaga.js:256](src/Redux/Saga/CMESaga.js#L256) |
| POST | `ActivityFulfillment/startTest` | Start the activity assessment. | [CMESaga.js:206](src/Redux/Saga/CMESaga.js#L206) |

### CME calendar and planner

| Method | Endpoint | Short purpose | Source |
| --- | --- | --- | --- |
| DELETE | `calender/deleteCMEPlanner` | Delete a CME planner entry. | [CMESaga.js:382](src/Redux/Saga/CMESaga.js#L382) |
| GET | `calender/userConferences` | Retrieve the user's conferences for the calendar. | [CMESaga.js:332](src/Redux/Saga/CMESaga.js#L332) |
| POST | `calender/saveCMEPlanner` | Save a CME planner entry. | [CMESaga.js:357](src/Redux/Saga/CMESaga.js#L357) |

### Credit vault and compliance

| Method | Endpoint | Short purpose | Source |
| --- | --- | --- | --- |
| DELETE | `creditVault/delete` | Delete a credit-vault record. | [CreditVaultSaga.js:89](src/Redux/Saga/CreditVaultSaga.js#L89) |
| POST | `creditVault/addEdit` | Add or edit a credit-vault record. | [Dashboardsaga.js:274](src/Redux/Saga/Dashboardsaga.js#L274) |
| POST | `creditVault/archiveList` | Retrieve archived credit records. | [CreditVaultSaga.js:33](src/Redux/Saga/CreditVaultSaga.js#L33) |
| POST | `creditVault/certificationBoardsList` | Retrieve board-specific credit records. | [CreditVaultSaga.js:61](src/Redux/Saga/CreditVaultSaga.js#L61) |
| POST | `creditVault/complianceList` | Retrieve CME compliance records. | [Dashboardsaga.js:216](src/Redux/Saga/Dashboardsaga.js#L216) |
| POST | `creditVault/downloadArchiveTranscript` | Request a transcript from archived credit records. | [CreditVaultSaga.js:147](src/Redux/Saga/CreditVaultSaga.js#L147) |
| POST | `creditVault/downloadTranscript` | Request a credit transcript. | [CreditVaultSaga.js:147](src/Redux/Saga/CreditVaultSaga.js#L147) |
| POST | `creditVault/list` | Retrieve credit-vault records. | [Dashboardsaga.js:341](src/Redux/Saga/Dashboardsaga.js#L341) |
| POST | `creditVault/list_v1` | Retrieve state-filtered credit-vault records. | [CreditVaultSaga.js:33](src/Redux/Saga/CreditVaultSaga.js#L33) |
| POST | `creditVault/stateReporting` | Submit credit information for state reporting. | [Dashboardsaga.js:370](src/Redux/Saga/Dashboardsaga.js#L370) |

### Profile and dashboards

| Method | Endpoint | Short purpose | Source |
| --- | --- | --- | --- |
| DELETE | `user/certificationInformationDelete` | Delete a certification record. | [ProfileSaga.js:226](src/Redux/Saga/ProfileSaga.js#L226) |
| DELETE | `user/licensureInformationDelete` | Delete a license record. | [ProfileSaga.js:186](src/Redux/Saga/ProfileSaga.js#L186) |
| POST | `user/boardDashboard` | Load CME compliance details for a certification board. | [Dashboardsaga.js:187](src/Redux/Saga/Dashboardsaga.js#L187) |
| POST | `user/certificateOCR` | Extract information from an uploaded certificate. | [Dashboardsaga.js:454](src/Redux/Saga/Dashboardsaga.js#L454) |
| POST | `user/certificationInformation` | Add or update a board certification. | [Dashboardsaga.js:426](src/Redux/Saga/Dashboardsaga.js#L426) |
| POST | `user/certificationInformationList` | Retrieve the user's certification records. | [ProfileSaga.js:206](src/Redux/Saga/ProfileSaga.js#L206) |
| POST | `user/changePassword` | Change the account password. | [Dashboardsaga.js:579](src/Redux/Saga/Dashboardsaga.js#L579) |
| POST | `user/contactInformation` | Save the user's contact details. | [ProfileSaga.js:33](src/Redux/Saga/ProfileSaga.js#L33) |
| POST | `user/dashboard` | Load dashboard summaries, progress, and recommendations. | [Dashboardsaga.js:95](src/Redux/Saga/Dashboardsaga.js#L95) |
| POST | `user/employmentInformation` | Save employment information. | [ProfileSaga.js:246](src/Redux/Saga/ProfileSaga.js#L246) |
| POST | `user/licensureInformation` | Add or update a state license. | [Dashboardsaga.js:312](src/Redux/Saga/Dashboardsaga.js#L312) |
| POST | `user/licensureInformationList` | Retrieve the user's license records. | [ProfileSaga.js:166](src/Redux/Saga/ProfileSaga.js#L166) |
| POST | `user/personalInformation` | Save the user's personal details. | [ProfileSaga.js:60](src/Redux/Saga/ProfileSaga.js#L60) |
| POST | `user/professionalInformation` | Save profession, credentials, and specialties. | [ProfileSaga.js:108](src/Redux/Saga/ProfileSaga.js#L108) |
| POST | `user/profile` | Retrieve the user's profile. | [Dashboardsaga.js:524](src/Redux/Saga/Dashboardsaga.js#L524) |
| POST | `user/specialtyCourses` | Retrieve courses matching the user's specialty. | [Dashboardsaga.js:550](src/Redux/Saga/Dashboardsaga.js#L550) |
| POST | `user/stateDashboard` | Load CME compliance details for a state. | [Dashboardsaga.js:187](src/Redux/Saga/Dashboardsaga.js#L187) |
| POST | `user/updateProfilePicture` | Upload or update the profile picture. | [ProfileSaga.js:87](src/Redux/Saga/ProfileSaga.js#L87) |

### Subscriptions and transaction reports

| Method | Endpoint | Short purpose | Source |
| --- | --- | --- | --- |
| POST | `HcpSubscription/subscriptions` | Retrieve healthcare-professional subscriptions. | [TransSaga.js:166](src/Redux/Saga/TransSaga.js#L166) |
| POST | `Payment/paymentsReport` | Retrieve conference payment/transaction history. | [TransSaga.js:31](src/Redux/Saga/TransSaga.js#L31) |
| POST | `Payment/walletReport` | Retrieve wallet transactions and reports. | [TransSaga.js:85](src/Redux/Saga/TransSaga.js#L85) |
| POST | `UserSubscription/cancelSubscription` | Cancel a subscription. | [TransSaga.js:193](src/Redux/Saga/TransSaga.js#L193) |
| POST | `UserSubscription/checkValidPromoCode` | Validate a subscription promotion code. | [WebcastSaga.js:475](src/Redux/Saga/WebcastSaga.js#L475) |
| POST | `UserSubscription/details` | Retrieve subscription plan/details for checkout. | [WebcastSaga.js:719](src/Redux/Saga/WebcastSaga.js#L719) |
| POST | `UserSubscription/offlinePayment` | Submit an offline subscription payment request. | [WebcastSaga.js:783](src/Redux/Saga/WebcastSaga.js#L783) |
| POST | `UserSubscription/payment` | Initiate a subscription payment. | [WebcastSaga.js:694](src/Redux/Saga/WebcastSaga.js#L694) |
| POST | `UserSubscription/saveUser` | Save user details for a subscription purchase. | [WebcastSaga.js:746](src/Redux/Saga/WebcastSaga.js#L746) |
| POST | `UserSubscription/subscriptions` | Retrieve the user's subscriptions. | [TransSaga.js:139](src/Redux/Saga/TransSaga.js#L139) |
| POST | `UserSubscription/transactions` | Retrieve subscription transaction history. | [TransSaga.js:58](src/Redux/Saga/TransSaga.js#L58) |
| POST | `UserSubscription/updateSubscription` | Update a subscription. | [TransSaga.js:220](src/Redux/Saga/TransSaga.js#L220) |

### Speakers, organizers, and enquiries

| Method | Endpoint | Short purpose | Source |
| --- | --- | --- | --- |
| POST | `Contact/speakerEnquiry` | Send a speaker enquiry. | [TransSaga.js:302](src/Redux/Saga/TransSaga.js#L302) |

### Cart, registration, and payment

| Method | Endpoint | Short purpose | Source |
| --- | --- | --- | --- |
| POST | `Transaction/RegistrationStatus` | Check conference registration status. | [WebcastSaga.js:594](src/Redux/Saga/WebcastSaga.js#L594) |
| POST | `Transaction/applyCouponcode` | Apply a coupon to the transaction. | [WebcastSaga.js:494](src/Redux/Saga/WebcastSaga.js#L494) |
| POST | `Transaction/cartFreeRegister` | Complete registration for free cart items. | [WebcastSaga.js:669](src/Redux/Saga/WebcastSaga.js#L669) |
| POST | `Transaction/freeRegister` | Register for a free conference/course. | [WebcastSaga.js:644](src/Redux/Saga/WebcastSaga.js#L644) |
| POST | `Transaction/interestConference` | Record interest or an enquiry for a conference. | [WebcastSaga.js:821](src/Redux/Saga/WebcastSaga.js#L821) |
| POST | `Transaction/payment` | Initiate a conference payment. | [WebcastSaga.js:303](src/Redux/Saga/WebcastSaga.js#L303) |
| POST | `Transaction/removeCouponcode` | Remove an applied coupon. | [WebcastSaga.js:519](src/Redux/Saga/WebcastSaga.js#L519) |
| POST | `User/walletBalance` | Retrieve the user's wallet balance. | [WebcastSaga.js:619](src/Redux/Saga/WebcastSaga.js#L619) |
| POST | `transaction/addBundleToCart` | Add a course bundle to the cart. | [WebcastSaga.js:378](src/Redux/Saga/WebcastSaga.js#L378) |
| POST | `transaction/addToCart` | Add a conference/course to the cart. | [WebcastSaga.js:378](src/Redux/Saga/WebcastSaga.js#L378) |
| POST | `transaction/cartCheckOut` | Prepare the cart for checkout. | [WebcastSaga.js:544](src/Redux/Saga/WebcastSaga.js#L544) |
| POST | `transaction/cartDetails` | Retrieve cart items and totals. | [WebcastSaga.js:429](src/Redux/Saga/WebcastSaga.js#L429) |
| POST | `transaction/cartItemsCount` | Retrieve the number of cart items. | [WebcastSaga.js:404](src/Redux/Saga/WebcastSaga.js#L404) |
| POST | `transaction/cartRegistration` | Save registration details for cart items. | [WebcastSaga.js:569](src/Redux/Saga/WebcastSaga.js#L569) |
| POST | `transaction/deleteCartItem` | Remove an item from the cart. | [WebcastSaga.js:454](src/Redux/Saga/WebcastSaga.js#L454) |
| POST | `transaction/paymentStatus` | Check a transaction's payment status. | [WebcastSaga.js:328](src/Redux/Saga/WebcastSaga.js#L328) |
| POST | `transaction/saveRegistration` | Save conference registration details. | [WebcastSaga.js:276](src/Redux/Saga/WebcastSaga.js#L276) |
| POST | `transaction/saveTickets` | Save ticket selections and calculate registration/invoice details. | [WebcastSaga.js:139](src/Redux/Saga/WebcastSaga.js#L139) |

## Dynamic routes and query details

- `BrowseByCategory/{category}` uses POST. The UI supplies `Specialty`, `Profession`, `Topic`, `Country`, `State`, `City`, or `monthYear` (the displayed “Month-Year” label maps to `monthYear`). See [BrowseScreen.js](src/Screen/HomePage/BrowseScreen.js).
- `master/states?country_id={country_id}` also appears with `country_id=1` for USA-only lists.
- `master/specialities` is called both without a query and with `?profession={profession}`.
- `master/certificationBoards` uses the query key `speclities` exactly as written in the code.
- `Conference/conferenceList` sometimes has an empty trailing `?`; it is consolidated into one row.
- `creditVault/delete` has a trailing space in its saga string; `deleteApi` trims the final URL before sending it.
- The embedded checkout bridge observes website `Conference/conferenceDetailPage` and `transaction/saveTickets` requests. These are the same routes listed above; the bridge does not introduce another fixed API route. See [useConferenceCheckout.js](src/Screen/GlobalSupport/hooks/useConferenceCheckout.js).

## External HTTP services

These use absolute URLs independently of the application API base. Keys and runtime values are placeholders.

| Method | Endpoint | Short purpose | Source |
| --- | --- | --- | --- |
| GET | `https://api.ipify.org?format=json` | Detect the device's public IP address. | [IPServer.js](src/Utils/Helpers/IPServer.js) |
| GET | `https://ipinfo.io/json` | Look up location for the current public IP. | [IPServer.js](src/Utils/Helpers/IPServer.js), [Main.js](src/Screen/Dashboard/Main.js) |
| GET | `https://ipinfo.io/{ip}/json` | Look up IP location for onboarding, country selection, and analytics. | [IPServer.js](src/Utils/Helpers/IPServer.js), [Analytics.js](src/Utils/Helpers/Analytics.js) |
| GET | `https://freeipapi.com/api/json` | Obtain current-IP location as a fallback. | [IPServer.js](src/Utils/Helpers/IPServer.js), [Main.js](src/Screen/Dashboard/Main.js) |
| GET | `https://freeipapi.com/api/json/{ip}` | Obtain location for a supplied IP as a fallback. | [IPServer.js](src/Utils/Helpers/IPServer.js) |
| GET | `https://ipapi.co/json/` | Obtain current-IP location from another fallback provider. | [IPServer.js](src/Utils/Helpers/IPServer.js) |
| GET | `https://ipapi.co/{ip}/json/` | Obtain location for a supplied IP from another fallback provider. | [IPServer.js](src/Utils/Helpers/IPServer.js) |
| GET | `https://ipwhois.app/json/` | Detect the guest's country for profession selection. | [GuestProfessionPopup.js](src/Screen/HomePage/GuestUserModule/components/GuestProfessionPopup.js) |
| GET | `https://maps.googleapis.com/maps/api/geocode/json?latlng={latitude},{longitude}&key={api_key}` | Convert device coordinates into address fields. | [Contact.js](src/Screen/Profile/Contact.js), [ContactUs.js](src/Screen/GlobalSupport/ContactUs.js), [CheckoutInputbox.js](src/Screen/DetailsPageWebcast/CheckoutInputbox.js) |
| GET | `https://maps.googleapis.com/maps/api/place/autocomplete/json` | Suggest matching places while typing an address; `input` and `key` query parameters are passed through Axios. | [AutoComplete.js](src/Screen/DetailsPageWebcast/AutoComplete.js) |
| GET | `https://itunes.apple.com/lookup?id={app_store_id}&country=us&_={timestamp}` | Check the latest iOS app version using its App Store ID. | [AppUpdate.js](src/Utils/Helpers/AppUpdate.js) |
| GET | `https://itunes.apple.com/lookup?bundleId={bundle_id}&country=us&_={timestamp}` | Fall back to an iOS version lookup using the bundle ID. | [AppUpdate.js](src/Utils/Helpers/AppUpdate.js) |
| GET | `https://play.google.com/store/apps/details?id={package}&hl=en&_={timestamp}` | Read the Play Store HTML to check the Android app version; this is a webpage fetch, not a JSON API. | [AppUpdate.js](src/Utils/Helpers/AppUpdate.js) |

## File and media requests

These are resource downloads rather than fixed business API routes. Runtime URLs can come from API responses, navigation parameters, or course content.

| Method | URL or pattern | Short purpose | Example source |
| --- | --- | --- | --- |
| GET | `https://static.emedevents.com/uploads/conferences/certificates/{file}` | Download or display an earned course certificate. | [Download.js](src/Components/Download.js), [ResumeDash.js](src/Components/ResumeDash.js) |
| GET | `https://static.emedevents.com/uploads/invoices/{file}` | Display an uploaded expense invoice. | [GlobalModal.js](src/Screen/CMEExpense.js/GlobalModal.js) |
| GET | `{fileUrl}` / API-provided document URL | Read or download expense documents, credit-vault files, registration documents, and payment receipts. | [CMEActivity.js](src/Screen/CMEExpense.js/CMEActivity.js), [FileCheck.js](src/Screen/CMECreditValut/FileCheck.js), [PngFile.js](src/Screen/CMECreditValut/PngFile.js), [Registration.js](src/Screen/Transcation/Registration.js), [CartPay.js](src/Components/CartPay.js) |
| GET | `{catalogueUrl}` / S3-hosted course PDF | Download course catalogues and profession-specific bundle brochures. | [CatlogDownload.js](src/Screen/DetailsPageWebcast/CatlogDownload.js), [ExploreCastCourse.js](src/Screen/DetailsPageWebcast/ExploreCastCourse.js) |
| GET | `{mediaUrl}` / `{candidateUrl}` / `{imageUri}` | Stream or download course media and load video thumbnail/storyboard resources. | [Video.js](src/Components/Video.js) |

## Scope notes

- Reviewed first-party application source, root JavaScript files, native application source, and tests for request usage. Dependencies, generated build outputs, static assets, mocked test URLs, and ordinary browser/navigation links are not business API endpoints.
- SDK-managed traffic (such as notifications, analytics, or payment SDK internals) has no fixed application-owned HTTP route to list unless explicitly called in this source.
- `NetInfo.fetch()` checks network connectivity; it is not an HTTP API endpoint. The `fetch()` calls in `LoginMobile.js` and `SplashMobile.js` refer to locally defined functions, not the global HTTP fetch API.
- `getApiWithParam` is defined as a GET helper but has no application call sites. No explicit PUT or PATCH endpoint calls were found.
- Routes appearing only in comments or interceptor matching rules, such as `user/forgotpassword`, are not treated as actual outgoing calls.
- This document describes implemented client usage; it cannot enumerate server-only routes or dynamically loaded website requests absent from the repository.
