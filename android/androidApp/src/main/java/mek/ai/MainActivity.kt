package mek.ai

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import mek.ai.ui.MekAiApp
import mek.ai.shared.Repository
import mek.ai.shared.LocalStore

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val repository = Repository(LocalStore(applicationContext))
        setContent { MekAiApp(repository) }
    }
}
