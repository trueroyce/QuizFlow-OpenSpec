## ADDED Requirements

### Requirement: Google result identifies the activity
The system SHALL include the classroom name, classroom join code, round number, output kind and frozen generation time in each new completed Google spreadsheet name (FR-M07-04).

#### Scenario: Export an ended activity
- **WHEN** a teacher exports a published ended round
- **THEN** the completed copy includes an appended activity information tab with classroom name, join code, round number, round ID, mode, question count, group count and UTC generation time
- **AND** original worksheets, original file and source snapshot remain preserved except winner answer cells in the completed copy

### Requirement: Metadata is safe and retryable
The system SHALL verify metadata together with completed answers and SHALL preserve operation idempotency and literal text safety (DEC-010, FR-M02-10).

#### Scenario: Response is lost after writing
- **WHEN** the metadata and answer batch succeeds but its response is lost
- **THEN** recheck verifies readback without creating or writing a duplicate

#### Scenario: Older output already exists
- **WHEN** an ended round previously produced an output without activity information
- **THEN** the next export uses the new versioned operation and leaves the previous cloud file unchanged
- **AND** repeated new exports reuse that new operation
