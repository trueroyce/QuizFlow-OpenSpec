## ADDED Requirements

### Requirement: Refresh joining origin after a private network change
The system SHALL provide an explicitly enabled adaptive LAN mode that updates the reachable join origin without restarting classroom services or changing activity data (QF-B03, FR-M04-03, FR-M04-04).

#### Scenario: Wi-Fi changes the host address
- **WHEN** adaptive mode detects a new unambiguous private physical IPv4
- **THEN** the old proxy closes and a new proxy binds before the QR origin is published
- **AND** the database, accepted answers, activity phase and localhost teacher endpoint remain unchanged

#### Scenario: No suitable address or binding fails
- **WHEN** the network is unavailable, ambiguous or cannot bind
- **THEN** joining QR is withheld and localhost remains available while adaptive mode retries

#### Scenario: Teacher reads updated QR
- **WHEN** the join origin changes
- **THEN** the teacher QR card refreshes it automatically and does not replace the new activity link with a late prior activity response

#### Scenario: Adaptive mode was not requested
- **WHEN** QF_LAN_AUTO is unset or zero
- **THEN** existing fixed-origin or localhost-only startup behavior is preserved
