package com.mek.theaetetus

import android.app.Application
import android.graphics.Bitmap
import androidx.activity.ComponentActivity
import androidx.compose.runtime.Composable
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.test.core.app.ApplicationProvider
import com.mek.theaetetus.data.AppDatabase
import com.mek.theaetetus.data.model.Area
import com.mek.theaetetus.data.model.Assignment
import com.mek.theaetetus.data.model.AssignmentType
import com.mek.theaetetus.data.model.CannabisEntry
import com.mek.theaetetus.data.model.ChatMessage
import com.mek.theaetetus.data.model.ChatRole
import com.mek.theaetetus.data.model.ReflectionAnswer
import com.mek.theaetetus.data.model.SessionLog
import com.mek.theaetetus.data.model.TestScore
import com.mek.theaetetus.ui.MainViewModel
import com.mek.theaetetus.ui.screens.AssignmentsScreen
import com.mek.theaetetus.ui.screens.CannabisScreen
import com.mek.theaetetus.ui.screens.ChatScreen
import com.mek.theaetetus.ui.screens.DashboardScreen
import com.mek.theaetetus.ui.screens.MoreScreen
import com.mek.theaetetus.ui.screens.ReflectionScreen
import com.mek.theaetetus.ui.screens.SessionsScreen
import com.mek.theaetetus.ui.theme.TheaetetusTheme
import kotlinx.coroutines.runBlocking
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File
import java.time.LocalDate

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class ScreenshotTest {

    @get:Rule
    val composeRule = createAndroidComposeRule<ComponentActivity>()

    private var seeded = false

    @Before
    fun seed() {
        if (seeded) return
        seeded = true
        val app = ApplicationProvider.getApplicationContext<Application>()
        val db = AppDatabase.get(app)
        runBlocking {
            val now = System.currentTimeMillis()
            val dayMs = 86_400_000L
            for (area in Area.entries) {
                db.testScoreDao().insert(TestScore(area = area, score = 4, timestamp = now - 30 * dayMs, isBaseline = true))
                db.testScoreDao().insert(TestScore(area = area, score = 6, timestamp = now - 14 * dayMs, note = "Goed gesprek gehad"))
                db.testScoreDao().insert(TestScore(area = area, score = 7, timestamp = now - 2 * dayMs))
            }
            db.assignmentDao().insert(
                Assignment(
                    title = "Hoofdstuk 3 lezen",
                    description = "Kritisch denken, hoofdstuk 3",
                    type = AssignmentType.EXERCISE,
                    link = "https://example.com",
                    completed = true,
                    completedAt = now,
                    createdAt = now - 5 * dayMs
                )
            )
            db.assignmentDao().insert(
                Assignment(
                    title = "Podcast: rustig hoofd",
                    type = AssignmentType.PODCAST,
                    createdAt = now - 3 * dayMs
                )
            )
            db.sessionDao().insert(
                SessionLog(
                    title = "Maandsessie november",
                    date = now - 10 * dayMs,
                    discussed = "Voortgang testresultaten",
                    improvements = "Vaker korte pauzes nemen",
                    agreements = "Wekelijkse check-in"
                )
            )
            db.reflectionDao().insert(
                ReflectionAnswer(
                    day = LocalDate.now().minusDays(1).toEpochDay(),
                    question = "Wat ging er vandaag beter dan verwacht?",
                    answer = "Ik heb me op één ding tegelijk gefocust."
                )
            )
            db.cannabisDao().insert(CannabisEntry(day = LocalDate.now().toEpochDay(), used = false))
            db.chatDao().insert(ChatMessage(role = ChatRole.USER, text = "Ik ervaar veel stress de laatste tijd", timestamp = now - 60_000))
            db.chatDao().insert(ChatMessage(role = ChatRole.COACH, text = "Het klinkt alsof er veel op je drukt. Wat speelt er op dit moment het meest?", timestamp = now - 30_000))
        }
    }

    private fun shoot(name: String, content: @Composable () -> Unit) {
        composeRule.setContent {
            TheaetetusTheme { content() }
        }
        composeRule.waitForIdle()
        org.robolectric.Shadows.shadowOf(android.os.Looper.getMainLooper()).idle()
        composeRule.waitForIdle()

        val width = 1080
        val height = 2340
        val decor = composeRule.activity.window.decorView
        decor.measure(
            android.view.View.MeasureSpec.makeMeasureSpec(width, android.view.View.MeasureSpec.EXACTLY),
            android.view.View.MeasureSpec.makeMeasureSpec(height, android.view.View.MeasureSpec.EXACTLY)
        )
        decor.layout(0, 0, width, height)
        composeRule.waitForIdle()

        val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
        decor.draw(android.graphics.Canvas(bitmap))
        val dir = File("../docs/screenshots").apply { mkdirs() }
        File(dir, "$name.png").outputStream().use {
            bitmap.compress(Bitmap.CompressFormat.PNG, 100, it)
        }
    }

    private fun vm(): MainViewModel =
        MainViewModel(ApplicationProvider.getApplicationContext<Application>())

    @Test
    fun screenshotCoach() = shoot("00-coach", { ChatScreen(vm()) })

    @Test
    fun screenshotDashboard() = shoot("01-dashboard", { DashboardScreen(vm()) })

    @Test
    fun screenshotAssignments() = shoot("02-opdrachten", { AssignmentsScreen(vm()) })

    @Test
    fun screenshotSessions() = shoot("03-sessies", { SessionsScreen(vm()) })

    @Test
    fun screenshotReflection() = shoot("04-reflectie", { ReflectionScreen(vm()) })

    @Test
    fun screenshotMore() = shoot("05-meer", { MoreScreen(vm(), onOpenCannabis = {}) })

    @Test
    fun screenshotCannabis() = shoot("06-cannabis", { CannabisScreen(vm()) })
}
