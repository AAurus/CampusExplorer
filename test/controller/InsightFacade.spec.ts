import {
	IInsightFacade,
	InsightDataset,
	InsightDatasetKind,
	InsightError,
	InsightResult,
	NotFoundError,
	ResultTooLargeError,
} from "../../src/controller/IInsightFacade";
import InsightFacade from "../../src/controller/InsightFacade";
import { clearDisk, getContentFromArchives, loadTestQuery } from "../TestUtil";

import { expect, use } from "chai";
import chaiAsPromised from "chai-as-promised";

use(chaiAsPromised);

export interface ITestQuery {
	title?: string;
	input: unknown;
	errorExpected: boolean;
	expected: any;
}

describe("InsightFacade", function () {
	let facade: IInsightFacade;

	// Declare datasets used in tests. You should add more datasets like this!
	let sections: string;
	let rooms: string;
	let simpleDataset: string;
	let simpleRooms: string;

	before(async function () {
		// This block runs once and loads the datasets.
		sections = await getContentFromArchives("sections-baseline-pair.zip");
		rooms = await getContentFromArchives("rooms-baseline-campus.zip");
		simpleDataset = await getContentFromArchives("sections-valid-simpleDataset.zip");
		simpleRooms = await getContentFromArchives("rooms-valid-singleBuilding.zip");

		// Just in case there is anything hanging around from a previous run of the test suite
		await clearDisk();
	});

	describe("AddDataset", function () {
		beforeEach(function () {
			// This section resets the insightFacade instance
			// This runs before each test
			facade = new InsightFacade();
		});

		afterEach(async function () {
			// This section resets the data directory (removing any cached data)
			// This runs after each test, which should make each test independent of the previous one
			await clearDisk();
		});

		it("should reject with an empty dataset id", async function () {
			try {
				await facade.addDataset("", sections, InsightDatasetKind.Sections);
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should reject with whitespace dataset id", async function () {
			try {
				await facade.addDataset("  ", sections, InsightDatasetKind.Sections);
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should reject with underscore before dataset id", async function () {
			try {
				await facade.addDataset("_dataset", simpleDataset, InsightDatasetKind.Sections);
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should reject with underscore after dataset id", async function () {
			try {
				await facade.addDataset("dataset_", simpleDataset, InsightDatasetKind.Sections);
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should reject with underscore middle dataset id", async function () {
			try {
				await facade.addDataset("data_set", simpleDataset, InsightDatasetKind.Sections);
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should reject with duplicate dataset id", async function () {
			try {
				await facade.addDataset("ubc", simpleDataset, InsightDatasetKind.Sections);
				await facade.addDataset("ubc", simpleDataset, InsightDatasetKind.Sections);
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should reject with incorrect dataset kind", async function () {
			try {
				await facade.addDataset("ubc", simpleDataset, InsightDatasetKind.Rooms);
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should reject with empty content string", async function () {
			try {
				await facade.addDataset("ubc", "", InsightDatasetKind.Sections);
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should reject with  not formatted content string", async function () {
			try {
				await facade.addDataset("ubc", "testingtesting", InsightDatasetKind.Sections);
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should reject with completely empty zip file", async function () {
			const emptyZip = await getContentFromArchives("sections-invalid-emptyZip.zip");

			try {
				await facade.addDataset("ubc", emptyZip, InsightDatasetKind.Sections);
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should reject with empty course folder zip", async function () {
			const emptyCourse = await getContentFromArchives("sections-invalid-emptyCourses.zip");

			try {
				await facade.addDataset("ubc", emptyCourse, InsightDatasetKind.Sections);
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should reject with no valid sections", async function () {
			const invalidSession = await getContentFromArchives("sections-invalid-noValidCourse.zip");

			try {
				await facade.addDataset("ubc", invalidSession, InsightDatasetKind.Sections);
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should reject with bad session data", async function () {
			const badData = await getContentFromArchives("sections-invalid-badData.zip");

			try {
				await facade.addDataset("ubc", badData, InsightDatasetKind.Sections);
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should reject with no sections", async function () {
			const noSections = await getContentFromArchives("sections-invalid-noSections.zip");

			try {
				await facade.addDataset("ubc", noSections, InsightDatasetKind.Sections);
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should reject with not JSON format", async function () {
			const notJson = await getContentFromArchives("sections-invalid-notJSONFormat.zip");

			try {
				await facade.addDataset("ubc", notJson, InsightDatasetKind.Sections);
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should pass with correct params", async function () {
			let dataset;

			try {
				dataset = await facade.addDataset("ubc", simpleDataset, InsightDatasetKind.Sections);
			} catch (_err) {
				return expect.fail("Should not have thrown error.");
			}
			return expect(dataset).to.deep.equal(["ubc"]);
		});

		it("should pass with  multiple correct add params", async function () {
			let dataset;

			try {
				await facade.addDataset("ubc", simpleDataset, InsightDatasetKind.Sections);
				dataset = await facade.addDataset("ubc2", simpleDataset, InsightDatasetKind.Sections);
			} catch (_err) {
				return expect.fail("Should not have thrown error.");
			}
			return expect(dataset).to.deep.equal(["ubc", "ubc2"]);
		});

		it("should reject with  datasets already added by other insightFacades", async function () {
			try {
				await facade.addDataset("ubc", simpleDataset, InsightDatasetKind.Sections);
				const newFacade = new InsightFacade();
				await newFacade.addDataset("ubc", simpleDataset, InsightDatasetKind.Sections);
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			return expect.fail("Should not have thrown error.");
		});

		it("should pass with  datasets added by other insightFacades", async function () {
			let dataset;

			try {
				await facade.addDataset("ubc1", simpleDataset, InsightDatasetKind.Sections);
				const newFacade = new InsightFacade();
				dataset = await newFacade.addDataset("ubc2", simpleDataset, InsightDatasetKind.Sections);
			} catch (_err) {
				return expect.fail("Should not have thrown error.");
			}
			return expect(dataset).to.deep.equal(["ubc1", "ubc2"]);
		});

		it("should pass with  adding Rooms dataset", async function () {
			let dataset;

			try {
				dataset = await facade.addDataset("ubc", rooms, InsightDatasetKind.Rooms);
			} catch (_err) {
				return expect.fail("Should not have thrown error.");
			}
			return expect(dataset).to.deep.equal(["ubc"]);
		});

		it("should pass with adding Rooms dataset with extra tables", async function () {
			let dataset;
			const extraTables = await getContentFromArchives("rooms-valid-extraTables.zip");

			try {
				dataset = await facade.addDataset("ubc", extraTables, InsightDatasetKind.Rooms);
			} catch (_err) {
				return expect.fail("Should not have thrown error.");
			}
			return expect(dataset).to.deep.equal(["ubc"]);
		});

		it("should reject adding a room dataset with invalid content structure", async function () {
			const invalidCampus = await getContentFromArchives("invalidRoom.zip");
			try {
				await facade.addDataset("campus", invalidCampus, InsightDatasetKind.Rooms);
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			return expect.fail("Should not have thrown error.");
		});

		it("should reject adding a room dataset with building but no rooms", async function () {
			const noRooms = await getContentFromArchives("rooms-invalid-buildingNoRooms.zip");
			try {
				await facade.addDataset("campus", noRooms, InsightDatasetKind.Rooms);
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			return expect.fail("Should not have thrown error.");
		});

		it("should handle missing building files in room dataset", async function () {
			const missingFilesCampus = await getContentFromArchives("rooms-valid-missingRoomFiles.zip");
			try {
				await facade.addDataset("campus", missingFilesCampus, InsightDatasetKind.Rooms);
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			return expect.fail("Should not have thrown error.");
		});

		it("should reject no valid rooms", async function () {
			const noData = await getContentFromArchives("rooms-invalid-noData.zip");
			try {
				await facade.addDataset("noData", noData, InsightDatasetKind.Rooms);
			} catch (err) {
				return expect(err).to.be.instanceof(InsightError);
			}
			return expect.fail("Should not have thrown error.");
		});
	});

	describe("removeDataset", function () {
		beforeEach(function () {
			// This section resets the insightFacade instance
			// This runs before each test
			facade = new InsightFacade();
		});

		afterEach(async function () {
			// This section resets the data directory (removing any cached data)
			// This runs after each test, which should make each test independent of the previous one
			await clearDisk();
		});

		it("should reject with  no dataset added", async function () {
			try {
				await facade.removeDataset("test");
			} catch (err) {
				return expect(err).to.be.instanceOf(NotFoundError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should reject with  incorrect dataset name", async function () {
			await facade.addDataset("test", simpleDataset, InsightDatasetKind.Sections);

			try {
				await facade.removeDataset("test2");
			} catch (err) {
				return expect(err).to.be.instanceOf(NotFoundError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should reject with  whitespace only id", async function () {
			await facade.addDataset("test", simpleDataset, InsightDatasetKind.Sections);

			try {
				await facade.removeDataset(" ");
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should reject with  underscore before id", async function () {
			await facade.addDataset("test", simpleDataset, InsightDatasetKind.Sections);

			try {
				await facade.removeDataset("_test");
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should reject with  underscore after id", async function () {
			await facade.addDataset("test", simpleDataset, InsightDatasetKind.Sections);

			try {
				await facade.removeDataset("test_");
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should reject with  underscore middle of id", async function () {
			await facade.addDataset("test", simpleDataset, InsightDatasetKind.Sections);

			try {
				await facade.removeDataset("te_st");
			} catch (err) {
				return expect(err).to.be.instanceOf(InsightError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should reject with  repeat removes of same id", async function () {
			await facade.addDataset("test", simpleDataset, InsightDatasetKind.Sections);

			try {
				await facade.removeDataset("test");
				await facade.removeDataset("test");
			} catch (err) {
				return expect(err).to.be.instanceOf(NotFoundError);
			}
			expect.fail("Should have thrown above.");
		});

		it("should accept with  proper remove", async function () {
			await facade.addDataset("test", simpleDataset, InsightDatasetKind.Sections);
			let removeResult;

			try {
				removeResult = await facade.removeDataset("test");
			} catch (_err) {
				return expect.fail("Should not have thrown error.");
			}
			return expect(removeResult).to.deep.equal("test");
		});

		it("should accept with  proper multiple removes", async function () {
			await facade.addDataset("test", simpleRooms, InsightDatasetKind.Rooms);
			await facade.addDataset("test2", simpleRooms, InsightDatasetKind.Rooms);
			let removeResult;

			try {
				removeResult = await facade.removeDataset("test");
				expect(removeResult).to.deep.equal("test");
				removeResult = await facade.removeDataset("test2");
			} catch (_err) {
				return expect.fail("Should not have thrown error.");
			}
			expect(removeResult).to.deep.equal("test2");
		});

		it("should accept with  random remove", async function () {
			await facade.addDataset("test", simpleDataset, InsightDatasetKind.Sections);
			await facade.addDataset("test2", simpleRooms, InsightDatasetKind.Rooms);
			await facade.addDataset("test3", simpleRooms, InsightDatasetKind.Rooms);
			let removeResult;

			try {
				removeResult = await facade.removeDataset("test2");
			} catch (_err) {
				return expect.fail("Should not have thrown error.");
			}
			return expect(removeResult).to.deep.equal("test2");
		});

		it("should accept with  adding removed id", async function () {
			await facade.addDataset("test", simpleDataset, InsightDatasetKind.Sections);
			let removeResult;

			try {
				removeResult = await facade.removeDataset("test");
				expect(removeResult).to.deep.equal("test");
				await facade.addDataset("test", simpleDataset, InsightDatasetKind.Sections);
				removeResult = await facade.removeDataset("test");
			} catch (_err) {
				return expect.fail("Should not have thrown error.");
			}
			return expect(removeResult).to.deep.equal("test");
		});

		it("should accept removing dataset added by different InsightFacade", async function () {
			await facade.addDataset("test", simpleRooms, InsightDatasetKind.Rooms);
			let removeResult;
			const newFacade = new InsightFacade();

			try {
				removeResult = await newFacade.removeDataset("test");
			} catch (_err) {
				return expect.fail("Should not have thrown error.");
			}
			return expect(removeResult).to.deep.equal("test");
		});
	});

	describe("listDatasets", function () {
		beforeEach(function () {
			// This section resets the insightFacade instance
			// This runs before each test
			facade = new InsightFacade();
		});

		afterEach(async function () {
			// This section resets the data directory (removing any cached data)
			// This runs after each test, which should make each test independent of the previous one
			await clearDisk();
		});

		it("should return empty list with no datasets added", async function () {
			const list = await facade.listDatasets();
			return expect(list).to.deep.equal([]);
		});

		it("should return single dataset", async function () {
			await facade.addDataset("test", simpleRooms, InsightDatasetKind.Rooms);

			const expectedResult: InsightDataset[] = [
				{
					id: "test",
					kind: InsightDatasetKind.Rooms,
					numRows: 4,
				},
			];

			const list = await facade.listDatasets();

			return expect(list).to.deep.equal(expectedResult);
		});

		it("should return multiple datasets", async function () {
			await facade.addDataset("test", sections, InsightDatasetKind.Sections);
			await facade.addDataset("test2", simpleRooms, InsightDatasetKind.Rooms);

			const expectedResult: InsightDataset[] = [
				{
					id: "test",
					kind: InsightDatasetKind.Sections,
					numRows: 64612,
				},
				{
					id: "test2",
					kind: InsightDatasetKind.Rooms,
					numRows: 4,
				},
			];

			const list = await facade.listDatasets();

			return expect(list).to.deep.equal(expectedResult);
		});

		it("should return multiple datasets added by different instance", async function () {
			await facade.addDataset("test", sections, InsightDatasetKind.Sections);
			await facade.addDataset("test2", simpleRooms, InsightDatasetKind.Rooms);

			const expectedResult: InsightDataset[] = [
				{
					id: "test",
					kind: InsightDatasetKind.Sections,
					numRows: 64612,
				},
				{
					id: "test2",
					kind: InsightDatasetKind.Rooms,
					numRows: 4,
				},
			];

			const newFacade = new InsightFacade();
			const list = await newFacade.listDatasets();

			return expect(list).to.deep.equal(expectedResult);
		});
	});

	describe("PerformQuery", function () {
		/**
		 * Loads the TestQuery specified in the test name and asserts the behaviour of performQuery.
		 *
		 * Note: the 'this' parameter is automatically set by Mocha and contains information about the test.
		 */
		async function checkQuery(this: Mocha.Context): Promise<Chai.Assertion> {
			if (!this.test) {
				throw new Error(
					"Invalid call to checkQuery." +
						"Usage: 'checkQuery' must be passed as the second parameter of Mocha's it(..) function." +
						"Do not invoke the function directly."
				);
			}
			// Destructuring assignment to reduce property accesses
			const { input, expected, errorExpected } = await loadTestQuery(this.test.title);
			let result: InsightResult[];
			try {
				result = await facade.performQuery(input);
			} catch (err) {
				if (!errorExpected) {
					expect.fail(`performQuery threw unexpected error: ${err}`);
				}

				if (expected === "InsightError") {
					return expect(err).to.be.instanceOf(InsightError);
				} else {
					return expect(err).to.be.instanceOf(ResultTooLargeError);
				}
			}
			if (errorExpected) {
				expect.fail(`performQuery resolved when it should have rejected with ${expected}`);
			}
			// should add a condition that if order is specified then do deep equal else has members
			// return expect(result).to.deep.equal(expected);
			// return expect(result).to.deep.members(expected);

			expect(result).to.have.lengthOf(expected.length);
			return expect(result).to.deep.members(expected);
		}

		before(async function () {
			facade = new InsightFacade();

			// Add the datasets to InsightFacade once.
			// Will *fail* if there is a problem reading ANY dataset.
			const loadDatasetPromises: Promise<string[]>[] = [
				facade.addDataset("sections", sections, InsightDatasetKind.Sections),
				facade.addDataset("rooms", rooms, InsightDatasetKind.Rooms),
			];

			try {
				await Promise.all(loadDatasetPromises);
			} catch (err) {
				throw new Error(`In PerformQuery Before hook, dataset(s) failed to be added. \n${err}`);
			}
		});

		after(async function () {
			await clearDisk();
		});

		// Valid Queries
		it("[valid/simple.json] SELECT dept, avg WHERE avg > 97", checkQuery);
		it("[valid/asteriksAfter.json] asteriks after", checkQuery);
		it("[valid/asteriksAround.json] asteriks around", checkQuery);
		it("[valid/asteriksBefore.json] asteriks before", checkQuery);
		it("[valid/complexQueryExample.json] complex Query Example", checkQuery);
		it("[valid/goodEq.json] good Eq", checkQuery);
		it("[valid/goodLt.json] good Lt", checkQuery);
		it("[valid/not,SuccessGt.json] not, Success Gt", checkQuery);
		it("[valid/not,SuccessLt.json] not, Success Lt", checkQuery);
		it("[valid/success,AndAverageRange.json] success, And Average Range", checkQuery);
		it("[valid/success,AndFakeSectionAndEq.json] success, And Fake Section And Eq", checkQuery);
		it("[valid/success,AndReturnNothing.json] success, And Return Nothing", checkQuery);
		it("[valid/success,AndSectionAndAverage.json] success, And Section And Average", checkQuery);
		it("[valid/success,AndSectionAndEq.json] success, And Section And Eq", checkQuery);
		it("[valid/success,OrBothFalse.json] success, Or Both False", checkQuery);
		it("[valid/success,OrBothTrue.json] success, Or Both True", checkQuery);
		it("[valid/success,OrOneTrue.json] success, Or One True", checkQuery);
		it("[valid/success,OrTripleConds.json] success, Or Triple Conds", checkQuery);
		it("[valid/successAndTripleConds.json] success And Triple Conds", checkQuery);
		it("[valid/successNestedAndNot.json] success Nested And Not", checkQuery);
		it("[valid/validSortDept.json] valid sort dept", checkQuery);
		it("[valid/validNoOrder.json] valid no order", checkQuery);

		// Invalid Queries
		it("[invalid/invalid.json] Query missing WHERE", checkQuery);
		it("[invalid/emptyWildcard.json] empty wildcard", checkQuery);
		it("[invalid/middleAsteriskWildcard.json] middle asterisk wildcard", checkQuery);
		it("[invalid/badEqBadMfield.json] bad Eq Bad Mfield", checkQuery);
		it("[invalid/badEqOnlyId.json] bad Eq Only Id", checkQuery);
		it("[invalid/badEqOnlyMfield.json] bad Eq Only Mfield", checkQuery);
		it("[invalid/badEqUnderscoreId.json] bad Eq Underscore Id", checkQuery);
		it("[invalid/badGtBadMfield.json] bad Gt Bad Mfield", checkQuery);
		it("[invalid/badGtOnlyId.json] bad Gt Only Id", checkQuery);
		it("[invalid/badGtOnlyMfield.json] bad Gt Only Mfield", checkQuery);
		it("[invalid/badGtUnderscoreInId.json] bad Gt Underscore In Id", checkQuery);
		it("[invalid/badLtBadMfield.json] bad Lt Bad Mfield", checkQuery);
		it("[invalid/badLtDoubleUnderscore.json] bad Lt Double Underscore", checkQuery);
		it("[invalid/badLtOnlyId.json] bad Lt Only Id", checkQuery);
		it("[invalid/badLtOnlyMfield.json] bad Lt Only Mfield", checkQuery);
		it("[invalid/badLtUnderscoreBeforeId.json] bad Lt Underscore Before Id", checkQuery);
		it("[invalid/badLtUnderscoreMiddleId.json] bad Lt Underscore Middle Id", checkQuery);
		it("[invalid/emptyOptions.json] empty Options", checkQuery);
		it("[invalid/invalidFilterKey.json] invalid Filter Key", checkQuery);
		it("[invalid/missingOptions.json] missing Options", checkQuery);
		it("[invalid/optionsColDne.json] options Col Dne", checkQuery);
		it("[invalid/orderColDne.json] order Col Dne", checkQuery);
		it("[invalid/resultTooBigGt.json] result Too Big Gt", checkQuery);
		it("[invalid/stringCompareEq.json] string Compare Eq", checkQuery);
		it("[invalid/stringCompareGt.json] string Compare Gt", checkQuery);
		it("[invalid/stringCompareLt.json] string Compare Lt", checkQuery);
		it("[invalid/failNot,FakeLogic.json] fail Not, Fake Logic", checkQuery);
		it("[invalid/invalidISNumber.json] invalid IS Number", checkQuery);
		it("[invalid/invalidEQString.json] invalid EQ String", checkQuery);
		it("[invalid/invalidLTString.json] invalid LT String", checkQuery);
		it("[invalid/invalidGTString.json] invalid GT String", checkQuery);
		it("[invalid/invalidOrderEmptyString.json] invalid order empty string", checkQuery);

		// Transformations and Order tests (C2 spec additions)
		it("[valid/numTransformations.json] Num Transformations", checkQuery);
		it("[valid/sectionsComplexTranformationAvgCount.json] Sections Complex Tranformation Avg Count", checkQuery);
		it("[valid/sectionsTranformationCount.json] Sections Tranformation Count", checkQuery);
		it("[valid/validEmptySectionsWhere.json] Empty Sections Where", checkQuery);

		// Room Tests
		it("[valid/complexTransformOrder1.json] Complex Transform Order1", checkQuery);
		it("[valid/complexTransformOrder2.json] Complex Transform Order2", checkQuery);
		it("[valid/complexTransformOrder3.json] Complex Transform Order3", checkQuery);
		it("[valid/orderDirDown.json] Order Dir Down", checkQuery);
		it("[valid/orderDirUp.json] Order Dir Up", checkQuery);
		it("[valid/roomLogicTest.json] Room Logic Test", checkQuery);
		it("[valid/roomQueryExample.json] Room Query Example", checkQuery);
		it("[valid/roomScomp.json] Room Scomp", checkQuery);
		it("[valid/roomSortMultipleKeys.json] Room Sort Multiple Keys", checkQuery);
		it("[valid/roomWildcard.json] Room Wildcard", checkQuery);
		it("[valid/transformationAvg.json] Transformation Avg", checkQuery);
		it("[valid/transformationCount.json] Transformation Count", checkQuery);
		it("[valid/transformationMax.json] Transformation Max", checkQuery);
		it("[valid/transformationMin.json] Transformation Min", checkQuery);
		it("[valid/transformationSum.json] Transformation Sum", checkQuery);
		it("[valid/validRoomColumnsMcomp.json] Valid Room Columns Mcomp", checkQuery);
		it("[valid/complexGrouping.json] Complex Grouping", checkQuery);
		it("[valid/latLonAnalysis.json] Lat Lon Analysis", checkQuery);
		it("[valid/allRooms.json] allRooms", checkQuery);

		it("[invalid/invalidRoomLogicTest.json] Invalid Room Logic Test", checkQuery);
		it("[invalid/invalidRoomSortNoKeys.json] Invalid Room Sort No Keys", checkQuery);
		it("[invalid/invalidTransformationAvg.json] Invalid Transformation Avg", checkQuery);
		it("[invalid/invalidTransformationMax.json] Invalid Transformation Max", checkQuery);
		it("[invalid/invalidTransformationMin.json] Invalid Transformation Min", checkQuery);
		it("[invalid/invalidTransformationSum.json] Invalid Transformation Sum", checkQuery);
		it("[invalid/invalidApplyToken.json] Invalid Apply Token", checkQuery);
		it("[invalid/invalidTransformationsBadGroupId.json] Invalid Transformations Bad Group Id", checkQuery);
		it("[invalid/invalidTransformationsEmptyGroup.json] Invalid Transformations Empty Group", checkQuery);
		it("[invalid/invalidTransformationsEmptyStringGroup.json] Invalid Transformations Empty String Group", checkQuery);
		it("[invalid/invalidTransformationsInvalidGroup.json] Invalid Transformations Invalid Group", checkQuery);
	});
});
