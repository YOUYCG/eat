import { defineComponent, ref, reactive, onMounted, nextTick } from 'vue';
import { ElMessage } from 'element-plus';
import { User, ChatDotRound, ChatLineRound, Bowl, Refresh } from '@element-plus/icons-vue';
import api from '../../services/api';
import mapUtils from '../../utils/mapData'; 